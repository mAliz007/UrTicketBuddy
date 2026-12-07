import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { AuthUser, UserRole } from "@urticketbuddy/contracts";
import { OrdersService } from "./orders.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";

@Controller("users/me/orders")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CUSTOMER, UserRole.ORGANIZER, UserRole.ADMIN)
export class UserOrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  async listMyOrders(
    @CurrentUser() user: AuthUser,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.ordersService.getUserOrders(
      user.id,
      page ? Number(page) : 1,
      pageSize ? Number(pageSize) : 20,
    );
  }

  @Get(":orderId")
  async getMyOrderDetail(
    @CurrentUser() user: AuthUser,
    @Param("orderId") orderId: string,
  ) {
    return this.ordersService.getUserOrderDetail(user.id, orderId);
  }
}
