import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { Repository, DataSource } from "typeorm";
import Redis from "ioredis";
import { randomUUID } from "crypto";
import {
  Order,
  Ticket,
  Event,
  EventSeat,
  User,
  RefreshToken,
  ResaleListing,
  OrganizerApplication,
} from "@urticketbuddy/db";
import {
  OrderStatus,
  TicketStatus,
  ResaleListingStatus,
  SeatState,
  UserRole,
  ErrorCode,
  AuditLogQuery,
  PaginatedAuditLogs,
  FlagOrderResponse,
  RevokeTicketResponse,
  CommissionSettingsResponse,
} from "@urticketbuddy/contracts";
import { RedisScriptsWrapper } from "@urticketbuddy/redis-scripts";
import {
  DATA_SOURCE,
  ORDER_REPOSITORY,
  TICKET_REPOSITORY,
  EVENT_SEAT_REPOSITORY,
  USER_REPOSITORY,
  REFRESH_TOKEN_REPOSITORY,
  REDIS_CLIENT,
  REDIS_SCRIPTS_WRAPPER,
} from "../../database/database.tokens";
import { AuditService } from "./audit.service";
import { PlatformSettingsService } from "./platform-settings.service";

export interface AdminActor {
  id?: string;
  userId?: string;
  email?: string;
  role?: string;
}

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    @Inject(DATA_SOURCE)
    private readonly dataSource: DataSource,
    @Inject(ORDER_REPOSITORY)
    private readonly orderRepository: Repository<Order>,
    @Inject(TICKET_REPOSITORY)
    private readonly ticketRepository: Repository<Ticket>,
    @Inject(EVENT_SEAT_REPOSITORY)
    private readonly eventSeatRepository: Repository<EventSeat>,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: Repository<User>,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    @Inject(REDIS_CLIENT)
    private readonly redisClient: Redis,
    @Inject(REDIS_SCRIPTS_WRAPPER)
    private readonly redisScriptsWrapper: RedisScriptsWrapper,
    private readonly auditService: AuditService,
    private readonly platformSettingsService: PlatformSettingsService,
  ) {}

  /**
   * Helper to normalize admin actor details for audit logs
   */
  private extractActor(adminUser: AdminActor) {
    const actorId =
      adminUser.id || adminUser.userId || adminUser.email || "admin";
    const actorRole = adminUser.role || UserRole.ADMIN;
    return { actorId, actorRole };
  }

  /**
   * Flags an order as fraudulent, increments seedVersion on all of its tickets
   * to invalidate their dynamic HMAC-SHA256 QR tokens, and records an audit log.
   */
  async flagOrder(
    orderId: string,
    adminUser: AdminActor,
    reason?: string,
    ipAddress?: string,
  ): Promise<FlagOrderResponse> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException({
        code: ErrorCode.NOT_FOUND,
        message: `Order ${orderId} not found`,
      });
    }

    const previousStatus = order.status;
    if (previousStatus === OrderStatus.FLAGGED) {
      this.logger.warn(
        `Order ${orderId} is already flagged. Skipping redundant invalidation.`,
      );
      return {
        success: true,
        orderId,
        status: OrderStatus.FLAGGED,
        invalidatedTicketsCount: 0,
      };
    }

    order.status = OrderStatus.FLAGGED;

    // Find and invalidate all tickets belonging to this order
    const tickets = await this.ticketRepository.find({
      where: { orderId },
    });

    for (const ticket of tickets) {
      ticket.seedVersion += 1;
    }

    const { actorId, actorRole } = this.extractActor(adminUser);

    await this.dataSource.transaction(async (manager) => {
      await manager.save(Order, order);
      if (tickets.length > 0) {
        await manager.save(Ticket, tickets);
      }
      await this.auditService.recordLog(
        {
          actorId,
          actorRole,
          action: "ORDER_FLAGGED",
          entityType: "Order",
          entityId: orderId,
          summary:
            reason ||
            `Order ${orderId} flagged as fraudulent. Incremented seedVersion on ${tickets.length} ticket(s) to invalidate signatures.`,
          beforeState: { status: previousStatus },
          afterState: {
            status: OrderStatus.FLAGGED,
            invalidatedTicketsCount: tickets.length,
          },
          ipAddress: ipAddress || null,
        },
        manager,
      );
    });

    this.logger.warn(
      `Order ${orderId} flagged as fraudulent by ${actorId}. ${tickets.length} ticket QR keys invalidated.`,
    );

    return {
      success: true,
      orderId,
      status: OrderStatus.FLAGGED,
      invalidatedTicketsCount: tickets.length,
    };
  }

  /**
   * Revokes a ticket:
   * 1. Sets ticket.status = 'REVOKED' and increments ticket.seedVersion += 1
   * 2. Sets corresponding EventSeat.status = 'AVAILABLE' in PostgreSQL
   * 3. Calls RedisScriptsWrapper.unsellSeats(eventId, [seatId]) to remove the seat from Redis sold set
   * 4. Publishes { eventId, seatId, state: 'AVAILABLE' } to Redis Pub/Sub channels
   * 5. Writes an audit log recording the revocation
   */
  async revokeTicket(
    ticketId: string,
    adminUser: AdminActor,
    reason?: string,
    ipAddress?: string,
  ): Promise<RevokeTicketResponse> {
    const ticket = await this.ticketRepository.findOne({
      where: { id: ticketId },
      relations: ["eventSeat"],
    });

    if (!ticket) {
      throw new NotFoundException({
        code: ErrorCode.TICKET_NOT_FOUND,
        message: `Ticket ${ticketId} not found`,
      });
    }

    if (ticket.status === TicketStatus.REVOKED) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: `Ticket ${ticketId} is already revoked`,
      });
    }

    const previousStatus = ticket.status;
    const previousSeedVersion = ticket.seedVersion;

    // 1. Mark ticket as REVOKED and rotate seedVersion
    ticket.status = TicketStatus.REVOKED;
    ticket.seedVersion += 1;

    // 2. Identify seat and mark EventSeat AVAILABLE in Postgres
    let seatIdStr = "";
    let seatEntity: EventSeat | null = null;
    if (ticket.eventSeat) {
      ticket.eventSeat.status = SeatState.AVAILABLE;
      seatEntity = ticket.eventSeat;
      seatIdStr = ticket.eventSeat.seatId;
    } else if (ticket.eventSeatId) {
      const seat = await this.eventSeatRepository.findOne({
        where: { id: ticket.eventSeatId },
      });
      if (seat) {
        seat.status = SeatState.AVAILABLE;
        seatEntity = seat;
        seatIdStr = seat.seatId;
      }
    }

    const { actorId, actorRole } = this.extractActor(adminUser);

    await this.dataSource.transaction(async (manager) => {
      await manager.save(Ticket, ticket);
      if (seatEntity) {
        await manager.save(EventSeat, seatEntity);
      }
      await this.auditService.recordLog(
        {
          actorId,
          actorRole,
          action: "TICKET_REVOKED",
          entityType: "Ticket",
          entityId: ticketId,
          summary:
            reason ||
            `Ticket ${ticketId} revoked. Seat ${seatIdStr} marked AVAILABLE and removed from sold set.`,
          beforeState: {
            status: previousStatus,
            seedVersion: previousSeedVersion,
          },
          afterState: {
            status: TicketStatus.REVOKED,
            seedVersion: ticket.seedVersion,
            seatId: seatIdStr,
          },
          ipAddress: ipAddress || null,
        },
        manager,
      );
    });

    // 3. Remove seat from Redis sold set (seat_sold:{eventId})
    if (seatIdStr && ticket.eventId) {
      try {
        await this.redisScriptsWrapper.unsellSeats(ticket.eventId, [seatIdStr]);
      } catch (err) {
        this.logger.warn(
          `Redis unsellSeats call for seat ${seatIdStr} on event ${ticket.eventId} encountered warning: ${err}`,
        );
      }

      // 4. Publish AVAILABLE update to Redis Pub/Sub channels
      const eventPayload = JSON.stringify({
        eventId: ticket.eventId,
        seatId: seatIdStr,
        state: SeatState.AVAILABLE,
      });

      try {
        await this.redisClient.publish(
          `seat-updates:${ticket.eventId}`,
          eventPayload,
        );
        await this.redisClient.publish("seat.state", eventPayload);
      } catch (err) {
        this.logger.warn(`Redis Pub/Sub broadcast encountered warning: ${err}`);
      }
    }

    return {
      success: true,
      ticketId,
      status: TicketStatus.REVOKED,
      seatId: seatIdStr,
      eventId: ticket.eventId,
    };
  }

  /**
   * Approves an organizer account and ensures an organizer tenant UUID is assigned.
   */
  async approveOrganizer(
    userId: string,
    adminUser: AdminActor,
    reason?: string,
    ipAddress?: string,
  ) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException({
        code: ErrorCode.NOT_FOUND,
        message: `User ${userId} not found`,
      });
    }

    const previousRole = user.role;
    user.role = UserRole.ORGANIZER;
    if (!user.organizerTenantId) {
      user.organizerTenantId = randomUUID();
    }

    await this.userRepository.save(user);

    if (typeof this.dataSource?.getRepository === "function") {
      const appRepo = this.dataSource.getRepository(OrganizerApplication);
      const pendingApp = await appRepo?.findOne?.({
        where: { userId, status: "PENDING" },
      });
      if (pendingApp) {
        pendingApp.status = "APPROVED";
        pendingApp.rejectionReason = null;
        await appRepo.save(pendingApp);
      }
    }

    const { actorId, actorRole } = this.extractActor(adminUser);
    await this.auditService.recordLog({
      actorId,
      actorRole,
      action: "ORGANIZER_APPROVED",
      entityType: "User",
      entityId: userId,
      summary:
        reason ||
        `User ${userId} (${user.email}) approved as Organizer with tenantId ${user.organizerTenantId}`,
      beforeState: { role: previousRole },
      afterState: {
        role: UserRole.ORGANIZER,
        organizerTenantId: user.organizerTenantId,
      },
      ipAddress: ipAddress || null,
    });

    return {
      success: true,
      userId: user.id,
      email: user.email,
      role: user.role,
      organizerTenantId: user.organizerTenantId,
    };
  }

  /**
   * Rejects an organizer account/application, clears organizerTenantId, and demotes to CUSTOMER.
   */
  async rejectOrganizer(
    userId: string,
    adminUser: AdminActor,
    reason?: string,
    ipAddress?: string,
  ) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException({
        code: ErrorCode.NOT_FOUND,
        message: `User ${userId} not found`,
      });
    }

    const previousRole = user.role;
    const previousTenantId = user.organizerTenantId ?? null;
    user.role = UserRole.CUSTOMER;
    user.organizerTenantId = null;

    await this.userRepository.save(user);

    if (typeof this.dataSource?.getRepository === "function") {
      const appRepo = this.dataSource.getRepository(OrganizerApplication);
      const pendingApp = await appRepo?.findOne?.({
        where: { userId, status: "PENDING" },
      });
      if (pendingApp) {
        pendingApp.status = "REJECTED";
        pendingApp.rejectionReason = reason || null;
        await appRepo.save(pendingApp);
      }
    }

    const { actorId, actorRole } = this.extractActor(adminUser);
    await this.auditService.recordLog({
      actorId,
      actorRole,
      action: "ORGANIZER_REJECTED",
      entityType: "User",
      entityId: userId,
      summary:
        reason ||
        `User ${userId} (${user.email}) organizer application rejected by admin.`,
      beforeState: {
        role: previousRole,
        organizerTenantId: previousTenantId,
      },
      afterState: {
        role: UserRole.CUSTOMER,
        organizerTenantId: null,
        status: "REJECTED",
      },
      ipAddress: ipAddress || null,
    });

    return {
      success: true,
      userId: user.id,
      email: user.email,
      role: user.role,
      organizerTenantId: null,
      status: "REJECTED",
    };
  }

  /**
   * Suspends a user account and immediately revokes all of their active refresh tokens.
   */
  async suspendUser(
    userId: string,
    adminUser: AdminActor,
    reason?: string,
    ipAddress?: string,
  ) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException({
        code: ErrorCode.NOT_FOUND,
        message: `User ${userId} not found`,
      });
    }

    user.isSuspended = true;
    await this.userRepository.save(user);

    // Revoke all active refresh tokens for the suspended user
    await this.refreshTokenRepository.update(
      { userId, isRevoked: false },
      { isRevoked: true },
    );

    const { actorId, actorRole } = this.extractActor(adminUser);
    await this.auditService.recordLog({
      actorId,
      actorRole,
      action: "USER_SUSPENDED",
      entityType: "User",
      entityId: userId,
      summary:
        reason ||
        `User ${userId} (${user.email}) suspended by admin. Active login refresh tokens revoked.`,
      beforeState: { role: user.role },
      afterState: { suspended: true },
      ipAddress: ipAddress || null,
    });

    return {
      success: true,
      userId: user.id,
      email: user.email,
      suspended: true,
    };
  }

  /**
   * Reads global commission rate.
   */
  async getCommissionSettings(): Promise<CommissionSettingsResponse> {
    const rate = await this.platformSettingsService.getCommissionRate();
    return {
      key: "commission_rate_percent",
      commissionRatePercent: rate,
      value: rate.toString(),
    };
  }

  /**
   * Updates global commission rate (0 to 50 percent).
   */
  async updateCommissionRate(
    rateInput: number | string,
    adminUser: AdminActor,
    ipAddress?: string,
  ): Promise<CommissionSettingsResponse> {
    const rate = Number(rateInput);
    if (isNaN(rate) || rate < 0 || rate > 50) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message:
          "Commission rate percent must be an integer or float between 0 and 50",
      });
    }

    const previousRate = await this.platformSettingsService.getCommissionRate();
    await this.platformSettingsService.setCommissionRate(rate);

    const { actorId, actorRole } = this.extractActor(adminUser);
    await this.auditService.recordLog({
      actorId,
      actorRole,
      action: "COMMISSION_RATE_UPDATED",
      entityType: "PlatformSetting",
      entityId: "commission_rate_percent",
      summary: `Global commission rate percent updated from ${previousRate}% to ${rate}%`,
      beforeState: { commissionRatePercent: previousRate },
      afterState: { commissionRatePercent: rate },
      ipAddress: ipAddress || null,
    });

    return {
      key: "commission_rate_percent",
      commissionRatePercent: rate,
      value: rate.toString(),
    };
  }

  /**
   * Fetches paginated and filterable audit logs.
   */
  async getAuditLogs(query: AuditLogQuery): Promise<PaginatedAuditLogs> {
    return this.auditService.getLogs(query);
  }

  private clampPagination(pageInput?: unknown, pageSizeInput?: unknown) {
    const page = Math.max(1, Math.trunc(Number(pageInput) || 1));
    const pageSize = Math.min(
      100,
      Math.max(1, Math.trunc(Number(pageSizeInput) || 15)),
    );
    return { page, pageSize, skip: (page - 1) * pageSize };
  }

  /**
   * Live platform KPIs aggregated directly from PostgreSQL for the Admin Console.
   */
  async getPlatformOverview() {
    const commissionRatePercent =
      await this.platformSettingsService.getCommissionRate();

    const eventRepo = this.dataSource.getRepository(Event);
    const appRepo = this.dataSource.getRepository(OrganizerApplication);
    const resaleRepo = this.dataSource.getRepository(ResaleListing);

    const [
      totalUsers,
      suspendedUsers,
      totalOrganizers,
      pendingApplications,
      totalEvents,
      publishedEvents,
      totalOrders,
      flaggedOrders,
      revenueRow,
      issuedTickets,
      checkedInTickets,
      revokedTickets,
      activeResaleListings,
      soldResaleListings,
    ] = await Promise.all([
      this.userRepository.count(),
      this.userRepository.count({ where: { isSuspended: true } }),
      this.userRepository.count({ where: { role: UserRole.ORGANIZER } }),
      appRepo.count({ where: { status: "PENDING" } }).catch(() => 0),
      eventRepo.count(),
      eventRepo.count({ where: { status: "PUBLISHED" } }),
      this.orderRepository.count(),
      this.orderRepository.count({ where: { status: OrderStatus.FLAGGED } }),
      this.orderRepository
        .createQueryBuilder("o")
        .select("COALESCE(SUM(o.totalAmount), 0)", "gross")
        .addSelect("MAX(o.currency)", "currency")
        .where("o.status != :flagged", { flagged: OrderStatus.FLAGGED })
        .getRawOne<{ gross?: string | number; currency?: string }>(),
      this.ticketRepository.count({ where: { status: TicketStatus.ISSUED } }),
      this.ticketRepository.count({
        where: { status: TicketStatus.CHECKED_IN },
      }),
      this.ticketRepository.count({ where: { status: TicketStatus.REVOKED } }),
      resaleRepo.count({ where: { status: ResaleListingStatus.ACTIVE } }),
      resaleRepo.count({ where: { status: ResaleListingStatus.SOLD } }),
    ]);

    return {
      users: {
        total: totalUsers,
        organizers: totalOrganizers,
        suspended: suspendedUsers,
      },
      applications: {
        pending: pendingApplications,
      },
      events: {
        total: totalEvents,
        published: publishedEvents,
      },
      orders: {
        total: totalOrders,
        flagged: flaggedOrders,
        grossVolumeMinor: Math.round(Number(revenueRow?.gross ?? 0)),
        currency: revenueRow?.currency || "PKR",
      },
      tickets: {
        issued: issuedTickets,
        checkedIn: checkedInTickets,
        revoked: revokedTickets,
      },
      resale: {
        active: activeResaleListings,
        sold: soldResaleListings,
      },
      commissionRatePercent,
    };
  }

  /**
   * Lists organizer onboarding applications joined with applicant user info.
   */
  async listOrganizerApplications(params: {
    status?: string;
    page?: unknown;
    pageSize?: unknown;
  }) {
    const { page, pageSize, skip } = this.clampPagination(
      params.page,
      params.pageSize,
    );

    const statusFilter = (params.status ?? "").trim().toUpperCase();
    const validStatus =
      statusFilter && ["PENDING", "APPROVED", "REJECTED"].includes(statusFilter)
        ? statusFilter
        : undefined;

    let allRows: OrganizerApplication[] = [];
    try {
      const appRepo = this.dataSource.getRepository(OrganizerApplication);
      allRows = await appRepo.find({
        ...(validStatus ? { where: { status: validStatus } } : {}),
        relations: ["user"],
        order: { createdAt: "DESC" },
      });
    } catch (err) {
      const code = (err as { code?: string })?.code;
      const msg = err instanceof Error ? err.message : String(err);
      if (code === "42P01" || msg.includes("organizer_applications")) {
        return { items: [], page, pageSize, total: 0 };
      }
      throw err;
    }

    const rankOf = (s?: string) =>
      s === "PENDING" ? 0 : s === "REJECTED" ? 1 : 2;
    const sorted = [...allRows].sort((a, b) => {
      const rDiff = rankOf(a.status) - rankOf(b.status);
      if (rDiff !== 0) return rDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const total = sorted.length;
    const rows = sorted.slice(skip, skip + pageSize);

    const items = rows.map((app) => ({
      id: app.id,
      userId: app.userId,
      organizationName: app.organizationName,
      contactEmail: app.contactEmail,
      venueDescription: app.venueDescription,
      status: app.status,
      rejectionReason: app.rejectionReason,
      createdAt: app.createdAt,
      applicant: app.user
        ? {
            id: app.user.id,
            email: app.user.email,
            firstName: app.user.firstName,
            lastName: app.user.lastName,
            role: app.user.role,
          }
        : null,
    }));

    return { items, page, pageSize, total };
  }

  /**
   * Lists platform users (with passwordHash strictly excluded), supporting search & role filters.
   */
  async listUsers(params: {
    q?: string;
    role?: string;
    page?: unknown;
    pageSize?: unknown;
  }) {
    const { page, pageSize, skip } = this.clampPagination(
      params.page,
      params.pageSize,
    );
    const qb = this.userRepository.createQueryBuilder("u");

    const q = (params.q ?? "").trim();
    if (q) {
      qb.andWhere(
        "(u.email ILIKE :q OR u.firstName ILIKE :q OR u.lastName ILIKE :q)",
        { q: `%${q}%` },
      );
    }

    const role = (params.role ?? "").trim().toUpperCase();
    if (role && role !== "ALL") {
      qb.andWhere("u.role = :role", { role });
    }

    const [rows, total] = await qb
      .orderBy("u.createdAt", "DESC")
      .skip(skip)
      .take(pageSize)
      .getManyAndCount();

    const items = rows.map((u) => ({
      id: u.id,
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      role: u.role,
      organizerTenantId: u.organizerTenantId,
      isSuspended: Boolean(u.isSuspended),
      createdAt: u.createdAt,
    }));

    return { items, page, pageSize, total };
  }

  /**
   * Lists customer orders joined with event and buyer details.
   */
  async listOrders(params: {
    status?: string;
    page?: unknown;
    pageSize?: unknown;
  }) {
    const { page, pageSize, skip } = this.clampPagination(
      params.page,
      params.pageSize,
    );
    const qb = this.orderRepository
      .createQueryBuilder("o")
      .leftJoinAndSelect("o.event", "event");

    const status = (params.status ?? "").trim().toUpperCase();
    if (status && status !== "ALL") {
      qb.where("o.status = :status", { status });
    }

    const [rows, total] = await qb
      .orderBy("o.createdAt", "DESC")
      .skip(skip)
      .take(pageSize)
      .getManyAndCount();

    const userIds = Array.from(
      new Set(
        rows
          .map((o) => o.userId)
          .filter((id) =>
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              id,
            ),
          ),
      ),
    );
    const buyersById = new Map<
      string,
      { email: string; firstName: string; lastName: string }
    >();
    if (userIds.length > 0) {
      const buyers = await this.userRepository
        .createQueryBuilder("u")
        .where("u.id IN (:...userIds)", { userIds })
        .getMany();
      for (const b of buyers) {
        buyersById.set(b.id, {
          email: b.email,
          firstName: b.firstName,
          lastName: b.lastName,
        });
      }
    }

    const items = rows.map((o) => ({
      id: o.id,
      userId: o.userId,
      buyer: buyersById.get(o.userId) ?? null,
      eventId: o.eventId,
      eventName: o.event?.name ?? null,
      totalAmountMinor: Math.round(Number(o.totalAmount ?? 0)),
      currency: o.currency,
      status: o.status,
      paymentGatewayRef: o.paymentGatewayRef,
      createdAt: o.createdAt,
    }));

    return { items, page, pageSize, total };
  }

  /**
   * Lists issued/checked-in/revoked tickets joined with event, seat code, and owner email.
   */
  async listTickets(params: {
    status?: string;
    page?: unknown;
    pageSize?: unknown;
  }) {
    const { page, pageSize, skip } = this.clampPagination(
      params.page,
      params.pageSize,
    );
    const qb = this.ticketRepository
      .createQueryBuilder("t")
      .leftJoinAndSelect("t.event", "event")
      .leftJoinAndSelect("t.eventSeat", "seat");

    const status = (params.status ?? "").trim().toUpperCase();
    if (status && status !== "ALL") {
      qb.where("t.status = :status", { status });
    }

    const [rows, total] = await qb
      .orderBy("t.createdAt", "DESC")
      .skip(skip)
      .take(pageSize)
      .getManyAndCount();

    const ownerIds = Array.from(
      new Set(
        rows
          .map((t) => t.ownerId)
          .filter((id) =>
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              id,
            ),
          ),
      ),
    );
    const ownersById = new Map<
      string,
      { email: string; firstName: string; lastName: string }
    >();
    if (ownerIds.length > 0) {
      const owners = await this.userRepository
        .createQueryBuilder("u")
        .where("u.id IN (:...ownerIds)", { ownerIds })
        .getMany();
      for (const u of owners) {
        ownersById.set(u.id, {
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
        });
      }
    }

    const items = rows.map((t) => ({
      id: t.id,
      eventId: t.eventId,
      eventName: t.event?.name ?? null,
      eventSeatId: t.eventSeatId,
      seatCode: t.eventSeat?.seatId ?? null,
      orderId: t.orderId,
      ownerId: t.ownerId,
      owner: ownersById.get(t.ownerId) ?? null,
      status: t.status,
      seedVersion: t.seedVersion,
      faceValueMinor: t.faceValueMinor,
      createdAt: t.createdAt,
    }));

    return { items, page, pageSize, total };
  }
}
