import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  SearchEventsResponseSchema,
  SearchSuggestResponseSchema,
  type SearchEventsResponse,
  type SearchSort,
  type SearchSuggestResponse,
} from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { queryKeys } from "@/lib/query";

export interface SearchEventsFilters {
  q?: string;
  city?: string;
  category?: string;
  from?: string;
  to?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  sort?: SearchSort;
  page?: number;
  pageSize?: number;
}

export function buildSearchEventsQueryString(
  filters: SearchEventsFilters,
): string {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set("q", filters.q.trim());
  if (filters.city?.trim()) params.set("city", filters.city.trim());
  if (filters.category?.trim()) params.set("category", filters.category.trim());
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);

  const hasAllGeo =
    filters.lat !== undefined &&
    filters.lng !== undefined &&
    filters.radiusKm !== undefined;
  if (hasAllGeo) {
    params.set("lat", String(filters.lat));
    params.set("lng", String(filters.lng));
    params.set("radiusKm", String(filters.radiusKm));
  }

  if (filters.sort) params.set("sort", filters.sort);
  params.set("page", String(filters.page ?? 1));
  params.set("pageSize", String(filters.pageSize ?? 12));
  return params.toString();
}

export async function fetchSearchEvents(
  filters: SearchEventsFilters,
): Promise<SearchEventsResponse> {
  const qs = buildSearchEventsQueryString(filters);
  const raw = await api.get<unknown>(`${API_ENDPOINTS.search.events}?${qs}`);
  return SearchEventsResponseSchema.parse(raw);
}

export async function fetchSearchSuggestions(
  q: string,
  limit = 8,
): Promise<SearchSuggestResponse> {
  const trimmed = q.trim();
  if (!trimmed) {
    return { suggestions: [] };
  }
  const params = new URLSearchParams({
    q: trimmed,
    limit: String(limit),
  });
  const raw = await api.get<unknown>(
    `${API_ENDPOINTS.search.suggest}?${params.toString()}`,
  );
  return SearchSuggestResponseSchema.parse(raw);
}

export function useDebouncedValue<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export function useSearchEvents(filters: SearchEventsFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.search.events({
      q: filters.q ?? "",
      city: filters.city ?? "",
      category: filters.category ?? "",
      from: filters.from ?? "",
      to: filters.to ?? "",
      lat: filters.lat ?? null,
      lng: filters.lng ?? null,
      radiusKm: filters.radiusKm ?? null,
      sort: filters.sort ?? "relevance",
      page: filters.page ?? 1,
      pageSize: filters.pageSize ?? 12,
    }),
    queryFn: () => fetchSearchEvents(filters),
    enabled,
  });
}

export function useSearchSuggestions(query: string, enabled = true) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: queryKeys.search.suggest(trimmed),
    queryFn: () => fetchSearchSuggestions(trimmed),
    enabled: enabled && trimmed.length > 0,
    staleTime: 15_000,
  });
}
