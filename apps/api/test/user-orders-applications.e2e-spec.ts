import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import {
  OrderStatus,
  OrganizerApplicationStatus,
} from "@urticketbuddy/contracts";
import { AuthService } from "../src/modules/auth/auth.service";
import { OrdersService } from "../src/modules/orders/orders.service";

describe("KAN-26 / UTB-23: Order History API & Organizer Applications", () => {
  describe("OrdersService.getUserOrders & getUserOrderDetail", () => {
    it("returns paginated orders newest-first with event summary and ticketIds", async () => {
      const orderId = "00000000-0000-4000-8000-000000000901";
      const eventId = "00000000-0000-4000-8000-000000000101";
      const ticketId = "00000000-0000-4000-8000-000000000701";

      const mockOrderRepo = {
        findAndCount: jest.fn().mockResolvedValue([
          [
            {
              id: orderId,
              userId: "user-1",
              eventId,
              totalAmount: 15000,
              currency: "PKR",
              status: OrderStatus.COMPLETED,
              paymentGatewayRef: "pay_123",
              event: {
                id: eventId,
                name: "Symphony Night",
                startTime: new Date("2026-12-20T18:00:00.000Z"),
              },
              createdAt: new Date("2026-12-07T00:00:00.000Z"),
              updatedAt: new Date("2026-12-07T00:00:00.000Z"),
            },
          ],
          1,
        ]),
        findOne: jest.fn(),
      };

      const mockDataSource = {
        getRepository: jest.fn().mockReturnValue({
          find: jest.fn().mockResolvedValue([{ id: ticketId }]),
        }),
      };

      const service = new OrdersService(
        mockDataSource as never,
        mockOrderRepo as never,
        {} as never,
        {} as never,
        {} as never,
        {} as never,
        {} as never,
      );

      const res = await service.getUserOrders("user-1", 1, 20);
      expect(res.total).toBe(1);
      expect(res.page).toBe(1);
      expect(res.pageSize).toBe(20);
      expect(res.items[0]).toMatchObject({
        id: orderId,
        totalAmount: 15000,
        status: OrderStatus.COMPLETED,
        paymentStatus: "PAID",
        ticketIds: [ticketId],
        event: { id: eventId, name: "Symphony Night" },
      });
    });

    it("throws 404 NotFoundException when another user requests someone else's order", async () => {
      const mockOrderRepo = {
        findOne: jest.fn().mockResolvedValue(null),
      };
      const service = new OrdersService(
        {} as never,
        mockOrderRepo as never,
        {} as never,
        {} as never,
        {} as never,
        {} as never,
        {} as never,
      );

      await expect(
        service.getUserOrderDetail("other-user", "order-owned-by-user-1"),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe("AuthService.submitOrganizerApplication", () => {
    it("creates a PENDING application and blocks duplicate open applications with 409", async () => {
      const stored: Array<Record<string, unknown>> = [];
      const mockAppRepo = {
        findOne: jest.fn().mockImplementation(async ({ where }) => {
          return (
            stored.find(
              (a) => a.userId === where.userId && a.status === where.status,
            ) ?? null
          );
        }),
        create: jest.fn().mockImplementation((input) => ({
          id: "00000000-0000-4000-8000-000000000401",
          ...input,
        })),
        save: jest.fn().mockImplementation(async (entity) => {
          stored.push(entity);
          return entity;
        }),
      };
      const mockDataSource = {
        getRepository: jest.fn().mockReturnValue(mockAppRepo),
      };

      const authService = new AuthService(
        {} as never,
        {} as never,
        new JwtService({}),
        undefined,
        mockDataSource as never,
      );

      const created = await authService.submitOrganizerApplication("user-1", {
        organizationName: "Lahore Arena Group",
        contactEmail: "ops@lahorearena.pk",
        venueDescription: "5,000-seat arena",
      });
      expect(created.status).toBe(OrganizerApplicationStatus.PENDING);

      await expect(
        authService.submitOrganizerApplication("user-1", {
          organizationName: "Duplicate Org",
          contactEmail: "dup@lahorearena.pk",
        }),
      ).rejects.toThrow(ConflictException);
    });

    it("rejects invalid application payloads with 422", async () => {
      const authService = new AuthService(
        {} as never,
        {} as never,
        new JwtService({}),
        undefined,
        {} as never,
      );

      await expect(
        authService.submitOrganizerApplication("user-1", {
          organizationName: "A",
          contactEmail: "not-an-email",
        }),
      ).rejects.toThrow(UnprocessableEntityException);
    });
  });
});
