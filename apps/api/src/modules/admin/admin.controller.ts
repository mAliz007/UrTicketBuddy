import {
  Controller,
  Get,
  Patch,
  Delete,
  Put,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  HttpCode,
  HttpStatus,
  Req,
  ParseUUIDPipe,
  BadRequestException,
} from "@nestjs/common";
import type { Request } from "express";
import {
  UserRole,
  ErrorCode,
  AuditLogQuery,
  AuditLogQuerySchema,
  UpdateCommissionRateDto,
  UpdateCommissionRateSchema,
  AdminReasonSchema,
} from "@urticketbuddy/contracts";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AdminService, AdminActor } from "./admin.service";
import { AuditLogInterceptor } from "./audit-log.interceptor";

@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(AuditLogInterceptor)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  /**
   * PATCH /api/v1/admin/orders/:orderId/flag
   * Flags order as fraudulent, increments ticket seedVersions, writes audit log.
   */
  @Patch("orders/:orderId/flag")
  @HttpCode(HttpStatus.OK)
  async flagOrder(
    @Param("orderId", new ParseUUIDPipe()) orderId: string,
    @CurrentUser() adminUser: AdminActor,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = AdminReasonSchema.safeParse(body || {});
    if (!parsed.success) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: "Invalid reason payload",
        details: parsed.error.issues,
      });
    }
    const ipAddress = (req.headers["x-forwarded-for"] as string) || req.ip;
    return this.adminService.flagOrder(
      orderId,
      adminUser,
      parsed.data.reason,
      ipAddress,
    );
  }

  /**
   * DELETE /api/v1/admin/tickets/:ticketId
   * Revokes ticket, resets seat to AVAILABLE in Postgres and Redis, broadcasts update, writes audit log.
   */
  @Delete("tickets/:ticketId")
  @HttpCode(HttpStatus.OK)
  async revokeTicket(
    @Param("ticketId", new ParseUUIDPipe()) ticketId: string,
    @CurrentUser() adminUser: AdminActor,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = AdminReasonSchema.safeParse(body || {});
    if (!parsed.success) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: "Invalid reason payload",
        details: parsed.error.issues,
      });
    }
    const ipAddress = (req.headers["x-forwarded-for"] as string) || req.ip;
    return this.adminService.revokeTicket(
      ticketId,
      adminUser,
      parsed.data.reason,
      ipAddress,
    );
  }

  /**
   * PATCH /api/v1/admin/organizers/:userId/approve
   * Approves organizer account and assigns organizerTenantId if missing.
   */
  @Patch("organizers/:userId/approve")
  @HttpCode(HttpStatus.OK)
  async approveOrganizer(
    @Param("userId", new ParseUUIDPipe()) userId: string,
    @CurrentUser() adminUser: AdminActor,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = AdminReasonSchema.safeParse(body || {});
    if (!parsed.success) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: "Invalid reason payload",
        details: parsed.error.issues,
      });
    }
    const ipAddress = (req.headers["x-forwarded-for"] as string) || req.ip;
    return this.adminService.approveOrganizer(
      userId,
      adminUser,
      parsed.data.reason,
      ipAddress,
    );
  }

  /**
   * PATCH /api/v1/admin/organizers/:userId/reject
   * Rejects organizer application/account, clears organizerTenantId, demotes to CUSTOMER, writes audit log.
   */
  @Patch("organizers/:userId/reject")
  @HttpCode(HttpStatus.OK)
  async rejectOrganizer(
    @Param("userId", new ParseUUIDPipe()) userId: string,
    @CurrentUser() adminUser: AdminActor,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = AdminReasonSchema.safeParse(body || {});
    if (!parsed.success) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: "Invalid reason payload",
        details: parsed.error.issues,
      });
    }
    const ipAddress = (req.headers["x-forwarded-for"] as string) || req.ip;
    return this.adminService.rejectOrganizer(
      userId,
      adminUser,
      parsed.data.reason,
      ipAddress,
    );
  }

  /**
   * PATCH /api/v1/admin/users/:userId/suspend
   * Suspends a user and invalidates all active sessions/refresh tokens.
   */
  @Patch("users/:userId/suspend")
  @HttpCode(HttpStatus.OK)
  async suspendUser(
    @Param("userId", new ParseUUIDPipe()) userId: string,
    @CurrentUser() adminUser: AdminActor,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = AdminReasonSchema.safeParse(body || {});
    if (!parsed.success) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: "Invalid reason payload",
        details: parsed.error.issues,
      });
    }
    const ipAddress = (req.headers["x-forwarded-for"] as string) || req.ip;
    return this.adminService.suspendUser(
      userId,
      adminUser,
      parsed.data.reason,
      ipAddress,
    );
  }

  /**
   * GET /api/v1/admin/settings/commission
   * Reads current global commission rate percent.
   */
  @Get("settings/commission")
  @HttpCode(HttpStatus.OK)
  async getCommission() {
    return this.adminService.getCommissionSettings();
  }

  /**
   * PUT /api/v1/admin/settings/commission
   * Updates global commission rate percent (0 to 50 percent).
   */
  @Put("settings/commission")
  @HttpCode(HttpStatus.OK)
  async updateCommission(
    @Body() body: UpdateCommissionRateDto,
    @CurrentUser() adminUser: AdminActor,
    @Req() req: Request,
  ) {
    const parsed = UpdateCommissionRateSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message:
          "Invalid commission rate payload: must be between 0 and 50 percent",
        details: parsed.error.issues,
      });
    }
    const rate =
      parsed.data.commissionRatePercent ??
      parsed.data.commissionRate ??
      parsed.data.value;
    const ipAddress = (req.headers["x-forwarded-for"] as string) || req.ip;
    return this.adminService.updateCommissionRate(
      rate as number,
      adminUser,
      ipAddress,
    );
  }

  /**
   * GET /api/v1/admin/overview
   * Live PostgreSQL KPI aggregates for the Admin Console.
   */
  @Get("overview")
  @HttpCode(HttpStatus.OK)
  async getOverview() {
    return this.adminService.getPlatformOverview();
  }

  /**
   * GET /api/v1/admin/organizer-applications
   * Paginated list of organizer onboarding applications (?status=&page=&pageSize=).
   */
  @Get("organizer-applications")
  @HttpCode(HttpStatus.OK)
  async listOrganizerApplications(
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.adminService.listOrganizerApplications({
      status,
      page,
      pageSize,
    });
  }

  /**
   * GET /api/v1/admin/users
   * Paginated searchable user directory (?q=&role=&page=&pageSize=).
   */
  @Get("users")
  @HttpCode(HttpStatus.OK)
  async listUsers(
    @Query("q") q?: string,
    @Query("role") role?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.adminService.listUsers({ q, role, page, pageSize });
  }

  /**
   * GET /api/v1/admin/orders
   * Paginated customer orders list (?status=&page=&pageSize=).
   */
  @Get("orders")
  @HttpCode(HttpStatus.OK)
  async listOrders(
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.adminService.listOrders({ status, page, pageSize });
  }

  /**
   * GET /api/v1/admin/tickets
   * Paginated tickets list with seat codes and owner info (?status=&page=&pageSize=).
   */
  @Get("tickets")
  @HttpCode(HttpStatus.OK)
  async listTickets(
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.adminService.listTickets({ status, page, pageSize });
  }

  /**
   * GET /api/v1/admin/audit-logs
   * Filterable (?actorId=&action=&entityType=&page=&pageSize=) and paginated audit log trail.
   */
  @Get("audit-logs")
  @HttpCode(HttpStatus.OK)
  async getAuditLogs(@Query() query: AuditLogQuery) {
    const parsed = AuditLogQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: "Invalid audit log query parameters",
        details: parsed.error.issues,
      });
    }
    return this.adminService.getAuditLogs(parsed.data);
  }
}
