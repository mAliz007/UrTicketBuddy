import { http, HttpResponse } from "msw";
import { UserRole, type AuthUser } from "@urticketbuddy/contracts";
import { MOCK_FEATURED_EVENTS } from "@/features/marketing/useFeaturedEvents";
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
  http.post(apiUrl(API_ENDPOINTS.auth.login), () => {
    return HttpResponse.json({
      user: mockUser,
      accessToken: "mock-access-token",
    });
  }),

  http.post(apiUrl(API_ENDPOINTS.auth.register), () => {
    return HttpResponse.json(
      {
        user: mockUser,
        accessToken: "mock-access-token",
      },
      { status: 201 },
    );
  }),

  http.post(apiUrl(API_ENDPOINTS.auth.logout), () => {
    return HttpResponse.json({ success: true });
  }),

  http.get(apiUrl(API_ENDPOINTS.auth.me), () => {
    return HttpResponse.json({ user: mockUser });
  }),

  http.post(apiUrl(API_ENDPOINTS.auth.refresh), () => {
    return HttpResponse.json({
      user: mockUser,
      accessToken: "mock-refreshed-token",
    });
  }),

  http.get(apiUrl(API_ENDPOINTS.events.list), ({ request }) => {
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const page = Number(url.searchParams.get("page") ?? "1") || 1;
    const pageSize = Number(url.searchParams.get("pageSize") ?? "12") || 12;

    const filtered = MOCK_FEATURED_EVENTS.filter((ev) =>
      q ? ev.title.toLowerCase().includes(q) : true,
    );
    const start = (page - 1) * pageSize;

    return HttpResponse.json({
      items: filtered.slice(start, start + pageSize),
      page,
      pageSize,
      total: filtered.length,
    });
  }),

  http.get(apiUrl(API_ENDPOINTS.search.suggest), ({ request }) => {
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const limit = Number(url.searchParams.get("limit") ?? "8") || 8;
    const suggestions = MOCK_FEATURED_EVENTS.filter(
      (ev) =>
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.city.toLowerCase().includes(q),
    )
      .slice(0, limit)
      .map((ev) => ({
        id: ev.id,
        title: ev.title,
        city: ev.city,
      }));
    return HttpResponse.json({ suggestions });
  }),

  http.get(apiUrl(API_ENDPOINTS.search.events), ({ request }) => {
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const city = (url.searchParams.get("city") ?? "").trim().toLowerCase();
    const category = (url.searchParams.get("category") ?? "")
      .trim()
      .toLowerCase();
    const sort = url.searchParams.get("sort") ?? "relevance";
    const page = Number(url.searchParams.get("page") ?? "1") || 1;
    const pageSize = Number(url.searchParams.get("pageSize") ?? "12") || 12;

    const filtered = MOCK_FEATURED_EVENTS.filter((ev) => {
      if (
        q &&
        !ev.title.toLowerCase().includes(q) &&
        !ev.city.toLowerCase().includes(q) &&
        !ev.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (city && !ev.city.toLowerCase().includes(city)) return false;
      if (category && ev.category.toLowerCase() !== category) return false;
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sort === "price_asc") return a.minPrice - b.minPrice;
      if (sort === "price_desc") return b.minPrice - a.minPrice;
      if (sort === "date_asc")
        return Date.parse(a.startsAt) - Date.parse(b.startsAt);
      if (sort === "date_desc")
        return Date.parse(b.startsAt) - Date.parse(a.startsAt);
      return 0;
    });

    const start = (page - 1) * pageSize;
    return HttpResponse.json(
      {
        items: sorted.slice(start, start + pageSize),
        page,
        pageSize,
        total: sorted.length,
      },
      { headers: { "X-Search-Backend": "elasticsearch" } },
    );
  }),

  http.get(apiUrl(API_ENDPOINTS.orders.myOrders), () => {
    return HttpResponse.json({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
  }),

  http.get(apiUrl(API_ENDPOINTS.tickets.myTickets), () => {
    return HttpResponse.json([]);
  }),

  http.get(apiUrl(API_ENDPOINTS.resale.listings), () => {
    return HttpResponse.json({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
  }),

  http.get(apiUrl(API_ENDPOINTS.organizer.myApplication), () => {
    return HttpResponse.json(null);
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

  http.patch(
    apiUrl("/organizer/gate-staff/:staffId"),
    async ({ params, request }) => {
      const body = (await request.json().catch(() => ({}))) as {
        isActive?: boolean;
      };
      return HttpResponse.json({
        id: String(params.staffId ?? "staff-1"),
        isActive: body.isActive ?? false,
      });
    },
  ),

  http.get(apiUrl(API_ENDPOINTS.venues.list), () => {
    return HttpResponse.json({
      items: [],
    });
  }),

  http.get(apiUrl(API_ENDPOINTS.gate.metrics), ({ request }) => {
    const url = new URL(request.url);
    const eventId =
      url.searchParams.get("eventId") ?? "00000000-0000-4000-8000-000000000101";
    return HttpResponse.json({
      eventId,
      totalScans: 0,
      validScans: 0,
      rejectedScans: 0,
      entryVelocityPerMinute: 0,
    });
  }),

  http.delete(apiUrl("/events/:eventId"), ({ params }) => {
    return HttpResponse.json({
      deleted: true,
      id: String(params.eventId ?? ""),
    });
  }),
];
