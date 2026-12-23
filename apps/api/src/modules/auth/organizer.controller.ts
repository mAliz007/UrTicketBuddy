import {
  Controller,
  Get,
  Patch,
  Post,
  Param,
  Body,
  ParseUUIDPipe,
  UseGuards,
  UseInterceptors,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  UserRole,
  AuthUser,
  CreateGateStaffRequest,
  CreateOrganizerApplicationRequest,
} from "@urticketbuddy/contracts";
import { AuditLogInterceptor } from "../admin/audit-log.interceptor";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import { RolesGuard } from "./guards/roles.guard";
import { Roles } from "./decorators/roles.decorator";
import { CurrentUser } from "./decorators/current-user.decorator";

@Controller("organizer")
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(AuditLogInterceptor)
export class OrganizerController {
  constructor(private readonly authService: AuthService) {}

  @Roles(
    UserRole.CUSTOMER,
    UserRole.ORGANIZER,
    UserRole.GATE_STAFF,
    UserRole.ADMIN,
  )
  @Post("applications")
  @HttpCode(HttpStatus.CREATED)
  async submitApplication(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateOrganizerApplicationRequest,
  ) {
    return this.authService.submitOrganizerApplication(user.id, body);
  }

  @Roles(
    UserRole.CUSTOMER,
    UserRole.ORGANIZER,
    UserRole.GATE_STAFF,
    UserRole.ADMIN,
  )
  @Get("applications/me")
  async getMyApplication(@CurrentUser() user: AuthUser) {
    return this.authService.getMyOrganizerApplication(user.id);
  }

  @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
  @Get("gate-staff")
  async listGateStaff(@CurrentUser() user: AuthUser) {
    return this.authService.listGateStaff(user);
  }

  @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
  @Post("gate-staff")
  @HttpCode(HttpStatus.CREATED)
  async createGateStaff(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateGateStaffRequest,
  ) {
    return this.authService.createGateStaff(user, body);
  }

  @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
  @Patch("gate-staff/:staffId")
  async updateGateStaffStatus(
    @Param("staffId", new ParseUUIDPipe()) staffId: string,
    @CurrentUser() user: AuthUser,
    @Body() body: { isActive?: boolean },
  ) {
    return this.authService.setGateStaffActive(
      user,
      staffId,
      Boolean(body?.isActive),
    );
  }
}
