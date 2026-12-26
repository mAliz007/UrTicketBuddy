import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

/**
 * Standardized TanStack Query key conventions for apps/web.
 * Always use these factories so cache invalidation stays predictable.
 */
export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    me: () => [...queryKeys.auth.all, "me"] as const,
  },
  events: {
    all: ["events"] as const,
    list: (filters?: Record<string, unknown>) =>
      [...queryKeys.events.all, "list", filters ?? {}] as const,
    featured: () => [...queryKeys.events.all, "featured"] as const,
    detail: (eventId: string) =>
      [...queryKeys.events.all, "detail", eventId] as const,
    seatState: (eventId: string) =>
      [...queryKeys.events.all, "seatState", eventId] as const,
  },
  venues: {
    all: ["venues"] as const,
    detail: (venueId: string) =>
      [...queryKeys.venues.all, "detail", venueId] as const,
  },
  orders: {
    all: ["orders"] as const,
    myList: (page?: number) =>
      [...queryKeys.orders.all, "mine", page ?? 1] as const,
    detail: (orderId: string) =>
      [...queryKeys.orders.all, "detail", orderId] as const,
  },
  tickets: {
    all: ["tickets"] as const,
    myList: () => [...queryKeys.tickets.all, "mine"] as const,
    dynamicQr: (ticketId: string) =>
      [...queryKeys.tickets.all, "qr", ticketId] as const,
  },
  resale: {
    all: ["resale"] as const,
    listings: (eventId?: string) =>
      [...queryKeys.resale.all, "listings", eventId ?? "all"] as const,
  },
  organizer: {
    all: ["organizer"] as const,
    myApplication: () => [...queryKeys.organizer.all, "myApplication"] as const,
    gateStaff: () => [...queryKeys.organizer.all, "gateStaff"] as const,
    analytics: (eventId: string) =>
      [...queryKeys.organizer.all, "analytics", eventId] as const,
  },
  gate: {
    all: ["gate"] as const,
    metrics: () => [...queryKeys.gate.all, "metrics"] as const,
  },
  admin: {
    all: ["admin"] as const,
    overview: () => [...queryKeys.admin.all, "overview"] as const,
    applications: (filters?: Record<string, unknown>) =>
      [...queryKeys.admin.all, "applications", filters ?? {}] as const,
    users: (filters?: Record<string, unknown>) =>
      [...queryKeys.admin.all, "users", filters ?? {}] as const,
    orders: (filters?: Record<string, unknown>) =>
      [...queryKeys.admin.all, "orders", filters ?? {}] as const,
    tickets: (filters?: Record<string, unknown>) =>
      [...queryKeys.admin.all, "tickets", filters ?? {}] as const,
    commission: () => [...queryKeys.admin.all, "commission"] as const,
    auditLogs: (filters?: Record<string, unknown>) =>
      [...queryKeys.admin.all, "auditLogs", filters ?? {}] as const,
  },
  search: {
    all: ["search"] as const,
    events: (params: Record<string, unknown>) =>
      [...queryKeys.search.all, "events", params] as const,
    suggest: (q: string) => [...queryKeys.search.all, "suggest", q] as const,
  },
} as const;
