import { http, HttpResponse } from "msw";
import { UserRole, type AuthUser } from "@urticketbuddy/contracts";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";

const apiUrl = (path: string) =>
  `${env.VITE_API_BASE_URL.replace(/\/+$/, "")}${path}`;

const mockUser: AuthUser = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "customer@urticketbuddy.local",
  firstName: "Demo",
  lastName: "Customer",
  role: UserRole.CUSTOMER,
  organizerTenantId: null,
  createdAt: "2026-01-01T00:00:00.000Z",
};

export const handlers = [
  http.get(apiUrl(API_ENDPOINTS.auth.me), () => {
    return HttpResponse.json(mockUser);
  }),

  http.post(apiUrl(API_ENDPOINTS.auth.refresh), () => {
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(apiUrl(API_ENDPOINTS.orders.myOrders), () => {
    return HttpResponse.json({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
  }),

  http.post(apiUrl(API_ENDPOINTS.organizer.applications), () => {
    return HttpResponse.json(
      {
        id: "00000000-0000-4000-8000-000000000101",
        status: "PENDING",
      },
      { status: 201 },
    );
  }),

  http.get(apiUrl(API_ENDPOINTS.organizer.gateStaff), () => {
    return HttpResponse.json({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
  }),
];
