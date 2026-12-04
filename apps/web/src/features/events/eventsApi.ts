import { useQuery } from "@tanstack/react-query";
import type { PaginatedResult } from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { queryKeys } from "@/lib/query";

export interface PublicEventItem {
  id: string;
  title: string;
  description: string;
  city: string;
  category: string;
  startsAt: string;
  venueName: string;
  minPrice?: number;
}

export interface RawBackendEvent {
  id: string;
  name?: string;
  title?: string;
  description?: string | null;
  city?: string;
  category?: string;
  startTime?: string;
  startsAt?: string;
  venueName?: string;
  venue?: {
    name?: string;
    city?: string;
  } | null;
  minPrice?: number;
}

export function normalizeEventItem(raw: RawBackendEvent): PublicEventItem {
  return {
    id: raw.id,
    title: raw.title ?? raw.name ?? "Untitled Event",
    description: raw.description ?? "",
    city: raw.city ?? raw.venue?.city ?? "City TBA",
    category: raw.category ?? "Live Event",
    startsAt: raw.startsAt ?? raw.startTime ?? new Date().toISOString(),
    venueName: raw.venueName ?? raw.venue?.name ?? "Venue TBA",
    minPrice: typeof raw.minPrice === "number" ? raw.minPrice : undefined,
  };
}

export interface PublicEventsFilters {
  q?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export async function fetchPublicEvents(
  filters: PublicEventsFilters,
): Promise<PaginatedResult<PublicEventItem>> {
  const params = new URLSearchParams();
  params.set("status", "PUBLISHED");
  params.set("page", String(filters.page ?? 1));
  params.set("pageSize", String(filters.pageSize ?? 12));
  if (filters.q?.trim()) {
    params.set("q", filters.q.trim());
  }
  if (filters.from) {
    params.set("from", new Date(filters.from).toISOString());
  }
  if (filters.to) {
    params.set("to", new Date(filters.to).toISOString());
  }

  const data = await api.get<PaginatedResult<RawBackendEvent>>(
    `${API_ENDPOINTS.events.list}?${params.toString()}`,
  );

  return {
    items: (data.items ?? []).map(normalizeEventItem),
    page: data.page ?? 1,
    pageSize: data.pageSize ?? 12,
    total: data.total ?? 0,
  };
}

export function usePublicEvents(filters: PublicEventsFilters) {
  return useQuery({
    queryKey: queryKeys.events.list({ ...filters }),
    queryFn: () => fetchPublicEvents(filters),
  });
}
