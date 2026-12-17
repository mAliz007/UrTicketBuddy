import {
  Injectable,
  Inject,
  Optional,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
  Logger,
} from "@nestjs/common";
import { Repository, DataSource, In } from "typeorm";
import Redis from "ioredis";
import {
  Order,
  OrderItem,
  EventSeat,
  Ticket,
  TicketTier,
} from "@urticketbuddy/db";
import { RedisScriptsWrapper, RedisKeys } from "@urticketbuddy/redis-scripts";
import {
  ErrorCode,
  CheckoutRequestSchema,
  OrderStatus,
  UserRole,
} from "@urticketbuddy/contracts";
import {
  DATA_SOURCE,
  ORDER_REPOSITORY,
  ORDER_ITEM_REPOSITORY,
  EVENT_SEAT_REPOSITORY,
  REDIS_CLIENT,
  REDIS_SCRIPTS_WRAPPER,
} from "../../database/database.tokens";
import { MockPaymentService } from "./payment/mock-payment.service";
import { BloomService } from "../../common/bloom/bloom.service";
import { CheckoutDto } from "./dto/checkout.dto";

export const DEFAULT_SEAT_PRICE = 1000;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @Inject(DATA_SOURCE)
    private readonly dataSource: DataSource,
    @Inject(ORDER_REPOSITORY)
    private readonly orderRepository: Repository<Order>,
    @Inject(ORDER_ITEM_REPOSITORY)
    private readonly orderItemRepository: Repository<OrderItem>,
    @Inject(EVENT_SEAT_REPOSITORY)
    private readonly eventSeatRepository: Repository<EventSeat>,
    @Inject(REDIS_CLIENT)
    private readonly redisClient: Redis,
    @Inject(REDIS_SCRIPTS_WRAPPER)
    private readonly redisScripts: RedisScriptsWrapper,
    private readonly paymentService: MockPaymentService,
    @Optional()
    private readonly bloomService?: BloomService,
  ) {}

  async checkout(
    userId: string,
    dto: CheckoutDto,
  ): Promise<{
    id: string;
    userId: string;
    eventId: string;
    totalAmount: number;
    currency: string;
    status: string;
    paymentGatewayRef: string | null;
    items: Array<{
      id: string;
      orderId: string;
      eventSeatId: string;
      price: number;
    }>;
    createdAt: Date;
    updatedAt: Date;
  }> {
    if (!userId) {
      throw new UnauthorizedException({
        code: ErrorCode.UNAUTHORIZED,
        message: "Authenticated user is required",
      });
    }

    // Extract idempotency key from DTO before strict schema validation
    const { idempotencyKey: effectiveIdempotencyKey, ...schemaPayload } = dto;

    // Validate schema against CheckoutRequestSchema (.strict())
    const parsed = CheckoutRequestSchema.safeParse(schemaPayload);
    if (!parsed.success) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: "Invalid checkout request payload",
        details: parsed.error.issues,
      });
    }

    const { eventId, seatIds, paymentMethodToken } = parsed.data;
    const effectiveUserId = userId;
    const normalizedIdemKey = effectiveIdempotencyKey?.trim() || undefined;
    const idempotencyCacheKey = normalizedIdemKey
      ? `idempotency:checkout:${effectiveUserId}:${normalizedIdemKey}`
      : undefined;
    const idempotencyLockKey = normalizedIdemKey
      ? `idempotency:checkout:lock:${effectiveUserId}:${normalizedIdemKey}`
      : undefined;

    if (idempotencyCacheKey) {
      const cached = await this.redisClient.get(idempotencyCacheKey);
      if (cached) {
        this.logger.log(
          `Idempotency cache hit for key ${normalizedIdemKey} (user=${effectiveUserId})`,
        );
        return JSON.parse(cached);
      }
    }

    let idempotencyLockAcquired = false;
    if (idempotencyLockKey && typeof this.redisClient.set === "function") {
      const lockRes = await this.redisClient.set(
        idempotencyLockKey,
        "1",
        "EX",
        30,
        "NX",
      );
      if (lockRes === null) {
        const cachedAfterLock = idempotencyCacheKey
          ? await this.redisClient.get(idempotencyCacheKey)
          : null;
        if (cachedAfterLock) {
          return JSON.parse(cachedAfterLock);
        }
        throw new ConflictException({
          code: ErrorCode.IDEMPOTENCY_CONFLICT,
          message:
            "A checkout request with this Idempotency-Key is already in progress",
        });
      }
      idempotencyLockAcquired = true;
    }

    try {
      // Step 1: Verify that the user currently holds these specific seats in Redis
      const nowMs = Date.now();
      const snapshot = await this.redisScripts.getSnapshot(eventId, nowMs);

      for (const seatId of seatIds) {
        const hold = snapshot.holds[seatId];
        if (!hold) {
          // Double-check lock key directly for ownership
          const currentLockOwner = await this.redisClient.get(
            RedisKeys.seatLock(eventId, seatId),
          );
          if (currentLockOwner && currentLockOwner !== effectiveUserId) {
            throw new ConflictException({
              code: ErrorCode.SEAT_NOT_HELD_BY_YOU,
              message: `Seat ${seatId} is held by another user`,
            });
          }
          throw new ConflictException({
            code: ErrorCode.HOLD_EXPIRED,
            message: `Hold on seat ${seatId} has expired or was not acquired`,
          });
        }

        if (hold.userId !== effectiveUserId) {
          throw new ConflictException({
            code: ErrorCode.SEAT_NOT_HELD_BY_YOU,
            message: `Seat ${seatId} is held by another user`,
          });
        }

        if (hold.expiresAt <= nowMs) {
          throw new ConflictException({
            code: ErrorCode.HOLD_EXPIRED,
            message: `Hold on seat ${seatId} has expired`,
          });
        }
      }

      // Verify seats exist in PostgreSQL
      const seats = await this.eventSeatRepository.find({
        where: { eventId, seatId: In(seatIds) },
      });

      if (seats.length !== seatIds.length) {
        throw new BadRequestException({
          code: ErrorCode.VALIDATION_ERROR,
          message: "One or more requested seat IDs do not exist for this event",
        });
      }

      let eventTiers: TicketTier[] = [];
      if (
        this.dataSource &&
        typeof this.dataSource.getRepository === "function"
      ) {
        try {
          const tierRepo = this.dataSource.getRepository(TicketTier);
          if (tierRepo && typeof tierRepo.find === "function") {
            const found = await tierRepo.find({ where: { eventId } });
            if (Array.isArray(found)) {
              eventTiers = found.filter((t): t is TicketTier =>
                Boolean(t && typeof t.priceMinor === "number"),
              );
            }
          }
        } catch {
          eventTiers = [];
        }
      }

      const tierById = new Map(eventTiers.map((t) => [t.id, t.priceMinor]));
      const tierByName = new Map(
        eventTiers
          .filter((t) => typeof t.name === "string" && t.name.length > 0)
          .map((t) => [t.name.toLowerCase(), t.priceMinor]),
      );
      const fallbackTierPrice =
        eventTiers.length > 0
          ? Math.min(...eventTiers.map((t) => t.priceMinor))
          : DEFAULT_SEAT_PRICE;
      const resolveSeatPrice = (seat: EventSeat): number => {
        if (eventTiers.length === 0) {
          return DEFAULT_SEAT_PRICE;
        }
        if (seat.tierId) {
          const matched =
            tierById.get(seat.tierId) ??
            tierByName.get(seat.tierId.toLowerCase());
          if (matched !== undefined) {
            return matched;
          }
        }
        return fallbackTierPrice;
      };
      const orderCurrency = eventTiers[0]?.currency || "PKR";
      const totalAmount = seats.reduce(
        (sum, seat) => sum + resolveSeatPrice(seat),
        0,
      );

      // Step 2: Invoke the payment gateway service to charge the user
      const paymentResult = await this.paymentService.processPayment({
        amount: totalAmount,
        currency: orderCurrency,
        paymentMethodToken,
        idempotencyKey:
          effectiveIdempotencyKey ||
          `checkout_${eventId}_${effectiveUserId}_${Date.now()}`,
      });

      if (!paymentResult.success) {
        throw new BadRequestException({
          code: ErrorCode.PAYMENT_FAILED,
          message: paymentResult.error || "Payment charge failed",
        });
      }

      // Step 3: Execute Redis confirm_sold.lua atomically with fresh post-payment timestamp
      const confirmRes = await this.redisScripts.confirmSold(
        eventId,
        effectiveUserId,
        seatIds,
        Date.now(),
      );

      if (!confirmRes.success) {
        const isExpiredOrLost =
          confirmRes.code === "HOLD_EXPIRED" ||
          confirmRes.code === "SEAT_NOT_HELD_BY_YOU";
        this.logger.error(
          `CRITICAL: Payment ${paymentResult.transactionId ?? "unknown"} succeeded for user ${effectiveUserId} on event ${eventId}, but confirmSold failed with ${confirmRes.code} — compensating refund required`,
        );
        if (paymentResult.transactionId) {
          try {
            await this.paymentService.refundPayment({
              transactionId: paymentResult.transactionId,
              amount: totalAmount,
              reason: `Seat confirmation failed: ${confirmRes.code}`,
            });
            this.logger.log(
              `Compensating refund issued for transaction ${paymentResult.transactionId}`,
            );
          } catch (refundErr) {
            this.logger.error(
              `Failed to issue compensating refund for ${paymentResult.transactionId}: ${refundErr instanceof Error ? refundErr.message : String(refundErr)}`,
            );
          }
        }
        throw new ConflictException({
          code: isExpiredOrLost ? confirmRes.code : ErrorCode.CONFLICT,
          message: `Failed to confirm seat lock in Redis: ${confirmRes.code}`,
        });
      }

      // Step 4: Open a TypeORM transaction (dataSource.transaction())
      let createdOrder;
      try {
        createdOrder = await this.dataSource.transaction(async (manager) => {
          // Pessimistic write lock on EventSeat rows to serialize concurrent updates
          const lockedSeats = await manager.find(EventSeat, {
            where: { id: In(seats.map((s) => s.id)) },
            lock: { mode: "pessimistic_write" },
          });

          const alreadySold = lockedSeats.filter((s) => s.status === "SOLD");
          if (alreadySold.length > 0) {
            throw new ConflictException({
              code: ErrorCode.CONFLICT,
              message:
                "One or more seats have already been sold in the database",
            });
          }

          // Create Order
          const order = manager.create(Order, {
            userId: effectiveUserId,
            eventId,
            totalAmount,
            currency: orderCurrency,
            status: OrderStatus.COMPLETED,
            paymentGatewayRef: paymentResult.transactionId ?? null,
          });
          const savedOrder = await manager.save(Order, order);

          // Create OrderItems
          const orderItems = seats.map((seat) =>
            manager.create(OrderItem, {
              orderId: savedOrder.id,
              eventSeatId: seat.id,
              price: resolveSeatPrice(seat),
            }),
          );
          await manager.save(OrderItem, orderItems);

          // Update corresponding EventSeats to SOLD in PostgreSQL
          await manager.update(
            EventSeat,
            { id: In(seats.map((s) => s.id)) },
            { status: "SOLD" },
          );

          // Create and save Ticket records for each purchased seat
          const tickets = seats.map((seat) =>
            manager.create(Ticket, {
              eventId,
              eventSeatId: seat.id,
              orderId: savedOrder.id,
              ownerId: effectiveUserId,
              status: "ISSUED",
              seedVersion: 1,
              faceValueMinor: resolveSeatPrice(seat),
            }),
          );
          const savedTickets = await manager.save(Ticket, tickets);

          savedOrder.items = orderItems;
          return { order: savedOrder, tickets: savedTickets };
        });
      } catch (dbErr) {
        this.logger.error(
          `Checkout DB transaction failed for user ${effectiveUserId} on event ${eventId}: ${dbErr instanceof Error ? dbErr.message : String(dbErr)}`,
        );
        if (paymentResult.transactionId) {
          try {
            await this.paymentService.refundPayment({
              transactionId: paymentResult.transactionId,
              amount: totalAmount,
              reason: `Database transaction failed: ${dbErr instanceof Error ? dbErr.message : String(dbErr)}`,
            });
          } catch (refundErr) {
            this.logger.error(
              `Failed to issue compensating refund for ${paymentResult.transactionId}: ${refundErr instanceof Error ? refundErr.message : String(refundErr)}`,
            );
          }
        }
        try {
          await this.redisScripts.unsellSeats(eventId, seatIds);
        } catch (unsellErr) {
          this.logger.error(
            `Failed to rollback Redis sold state for event ${eventId}: ${unsellErr instanceof Error ? unsellErr.message : String(unsellErr)}`,
          );
        }
        throw dbErr;
      }

      // Register tickets in RedisBloom ticket prefilter
      if (this.bloomService && createdOrder.tickets) {
        for (const ticket of createdOrder.tickets) {
          await this.bloomService.add(ticket.id);
        }
      }

      // Step 5: Publish a Redis Pub/Sub event on seat-updates:{eventId} with state SOLD
      for (const seatId of seatIds) {
        const payload = JSON.stringify({
          eventId,
          seatId,
          state: "SOLD",
          userId: effectiveUserId,
        });

        try {
          await this.redisClient.publish(`seat-updates:${eventId}`, payload);
          await this.redisClient.publish("seat.state", payload);
        } catch (err) {
          this.logger.warn(
            `Failed to publish Redis seat-updates event: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }

      this.logger.log(
        `Order ${createdOrder.order.id} completed successfully for user ${effectiveUserId}, total ${totalAmount} PKR`,
      );

      // Step 6: Return the completed Order details
      const result = {
        id: createdOrder.order.id,
        userId: createdOrder.order.userId,
        eventId: createdOrder.order.eventId,
        totalAmount: Number(createdOrder.order.totalAmount),
        currency: createdOrder.order.currency,
        status: createdOrder.order.status,
        paymentGatewayRef: createdOrder.order.paymentGatewayRef,
        items: (createdOrder.order.items || []).map((item) => ({
          id: item.id,
          orderId: item.orderId,
          eventSeatId: item.eventSeatId,
          price: Number(item.price),
        })),
        createdAt: createdOrder.order.createdAt,
        updatedAt: createdOrder.order.updatedAt,
      };

      if (idempotencyCacheKey && typeof this.redisClient.set === "function") {
        try {
          await this.redisClient.set(
            idempotencyCacheKey,
            JSON.stringify(result),
            "EX",
            86400,
          );
        } catch (cacheErr) {
          this.logger.warn(
            `Failed to cache idempotency result for key ${normalizedIdemKey}: ${cacheErr instanceof Error ? cacheErr.message : String(cacheErr)}`,
          );
        }
      }

      return result;
    } finally {
      if (
        idempotencyLockAcquired &&
        idempotencyLockKey &&
        typeof this.redisClient.del === "function"
      ) {
        await this.redisClient.del(idempotencyLockKey).catch(() => undefined);
      }
    }
  }

  async getOrderById(
    id: string,
    requester?: { id?: string; userId?: string; role?: string },
  ): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: ["items", "event"],
    });

    if (!order) {
      throw new NotFoundException({
        code: ErrorCode.NOT_FOUND,
        message: `Order with id ${id} not found`,
      });
    }

    if (requester && requester.role !== UserRole.ADMIN) {
      const callerId = requester.id || requester.userId;
      if (!callerId || order.userId !== callerId) {
        throw new ForbiddenException({
          code: ErrorCode.FORBIDDEN,
          message: "Forbidden: you do not own this order",
        });
      }
    }

    return order;
  }

  private derivePaymentStatus(order: Order): string {
    if (order.status === OrderStatus.COMPLETED) return "PAID";
    if (order.status === OrderStatus.REFUNDED) return "REFUNDED";
    if (order.status === OrderStatus.CANCELLED) return "CANCELLED";
    if (order.status === OrderStatus.FLAGGED) return "FLAGGED";
    return "PENDING";
  }

  async getUserOrders(userId: string, rawPage = 1, rawPageSize = 20) {
    const page = Math.max(1, Number(rawPage) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(rawPageSize) || 20));

    const [orders, total] = await this.orderRepository.findAndCount({
      where: { userId },
      relations: ["event"],
      order: { createdAt: "DESC" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    const ticketRepo = this.dataSource.getRepository(Ticket);
    const items = await Promise.all(
      orders.map(async (order) => {
        const tickets = await ticketRepo.find({
          where: { orderId: order.id },
          select: ["id"],
        });
        return {
          id: order.id,
          userId: order.userId,
          eventId: order.eventId,
          totalAmount: Number(order.totalAmount),
          currency: order.currency,
          status: order.status,
          paymentStatus: this.derivePaymentStatus(order),
          paymentGatewayRef: order.paymentGatewayRef ?? null,
          event: order.event
            ? {
                id: order.event.id,
                name: order.event.name,
                startTime: order.event.startTime ?? null,
              }
            : null,
          ticketIds: tickets.map((t) => t.id),
          createdAt: order.createdAt,
          updatedAt: order.updatedAt,
        };
      }),
    );

    return { items, page, pageSize, total };
  }

  async getUserOrderDetail(userId: string, orderId: string) {
    const order = await this.orderRepository.findOne({
      where: { id: orderId, userId },
      relations: ["items", "event"],
    });

    if (!order) {
      throw new NotFoundException({
        code: ErrorCode.NOT_FOUND,
        message: `Order with id ${orderId} not found`,
      });
    }

    const tickets = await this.dataSource.getRepository(Ticket).find({
      where: { orderId: order.id },
      select: ["id"],
    });

    return {
      id: order.id,
      userId: order.userId,
      eventId: order.eventId,
      totalAmount: Number(order.totalAmount),
      currency: order.currency,
      status: order.status,
      paymentStatus: this.derivePaymentStatus(order),
      paymentGatewayRef: order.paymentGatewayRef ?? null,
      event: order.event
        ? {
            id: order.event.id,
            name: order.event.name,
            startTime: order.event.startTime ?? null,
          }
        : null,
      items: (order.items || []).map((item) => ({
        id: item.id,
        orderId: item.orderId,
        eventSeatId: item.eventSeatId,
        price: Number(item.price),
      })),
      ticketIds: tickets.map((t) => t.id),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
}
