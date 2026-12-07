import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { SearchSort } from "@urticketbuddy/contracts";
import { Badge, Button, Input, Select, Skeleton } from "@/components/ui";
import { formatLocalDateTime, formatMoney } from "@/lib/format";
import { SearchBar } from "./SearchBar";
import { useSearchEvents } from "./searchApi";

const SORT_OPTIONS: Array<{ value: SearchSort; label: string }> = [
  { value: "relevance", label: "Relevance" },
  { value: "date_asc", label: "Date: Soonest first" },
  { value: "date_desc", label: "Date: Latest first" },
  { value: "price_asc", label: "Price: Low to high" },
  { value: "price_desc", label: "Price: High to low" },
];

const CATEGORY_OPTIONS = [
  { value: "", label: "All categories" },
  { value: "Concert", label: "Concert" },
  { value: "Sports", label: "Sports" },
  { value: "Conference", label: "Conference" },
  { value: "Theater", label: "Theater" },
  { value: "Festival", label: "Festival" },
];

function parseOptionalNumber(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [queryInput, setQueryInput] = useState(searchParams.get("q") ?? "");
  const [city, setCity] = useState(searchParams.get("city") ?? "");
  const [category, setCategory] = useState(searchParams.get("category") ?? "");
  const [from, setFrom] = useState(searchParams.get("from") ?? "");
  const [to, setTo] = useState(searchParams.get("to") ?? "");
  const [latInput, setLatInput] = useState(searchParams.get("lat") ?? "");
  const [lngInput, setLngInput] = useState(searchParams.get("lng") ?? "");
  const [radiusInput, setRadiusInput] = useState(
    searchParams.get("radiusKm") ?? "",
  );
  const [sort, setSort] = useState<SearchSort>(
    (searchParams.get("sort") as SearchSort | null) ?? "relevance",
  );
  const [page, setPage] = useState(
    Math.max(1, Number(searchParams.get("page") ?? "1") || 1),
  );
  const [appliedQuery, setAppliedQuery] = useState(searchParams.get("q") ?? "");

  const lat = parseOptionalNumber(latInput);
  const lng = parseOptionalNumber(lngInput);
  const radiusKm = parseOptionalNumber(radiusInput);
  const hasAnyGeo =
    latInput.trim() !== "" ||
    lngInput.trim() !== "" ||
    radiusInput.trim() !== "";
  const geoIncomplete =
    hasAnyGeo &&
    (lat === undefined ||
      lng === undefined ||
      radiusKm === undefined ||
      radiusKm <= 0);

  const pageSize = 12;

  const syncUrlParams = (next: {
    q?: string;
    city?: string;
    category?: string;
    from?: string;
    to?: string;
    lat?: string;
    lng?: string;
    radiusKm?: string;
    sort?: SearchSort;
    page?: number;
  }) => {
    const params = new URLSearchParams();
    if (next.q?.trim()) params.set("q", next.q.trim());
    if (next.city?.trim()) params.set("city", next.city.trim());
    if (next.category?.trim()) params.set("category", next.category.trim());
    if (next.from) params.set("from", next.from);
    if (next.to) params.set("to", next.to);
    if (next.lat?.trim() && next.lng?.trim() && next.radiusKm?.trim()) {
      params.set("lat", next.lat.trim());
      params.set("lng", next.lng.trim());
      params.set("radiusKm", next.radiusKm.trim());
    }
    if (next.sort && next.sort !== "relevance") params.set("sort", next.sort);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    setSearchParams(params, { replace: true });
  };

  const { data, isLoading, isError, refetch } = useSearchEvents(
    {
      q: appliedQuery,
      city,
      category,
      from: from || undefined,
      to: to || undefined,
      lat: geoIncomplete ? undefined : lat,
      lng: geoIncomplete ? undefined : lng,
      radiusKm: geoIncomplete ? undefined : radiusKm,
      sort,
      page,
      pageSize,
    },
    !geoIncomplete,
  );

  const handleSubmitSearch = (nextQuery: string) => {
    setPage(1);
    setAppliedQuery(nextQuery);
    syncUrlParams({
      q: nextQuery,
      city,
      category,
      from,
      to,
      lat: latInput,
      lng: lngInput,
      radiusKm: radiusInput,
      sort,
      page: 1,
    });
  };

  const handleFilterFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleSubmitSearch(queryInput);
  };

  const handleReset = () => {
    setQueryInput("");
    setAppliedQuery("");
    setCity("");
    setCategory("");
    setFrom("");
    setTo("");
    setLatInput("");
    setLngInput("");
    setRadiusInput("");
    setSort("relevance");
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-extrabold text-content">Search Events</h1>
        <p className="text-sm text-content-muted">
          Find live events by keyword, city, category, date range, or distance.
        </p>
      </header>

      <form
        onSubmit={handleFilterFormSubmit}
        className="space-y-4 rounded-2xl border border-border bg-surface-elevated p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchBar
            value={queryInput}
            onChange={setQueryInput}
            onSubmit={handleSubmitSearch}
            onSelectSuggestion={(item) => handleSubmitSearch(item.title)}
          />
          <Button type="submit" className="shrink-0">
            Search
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handleReset}
            className="shrink-0"
          >
            Clear
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            label="City"
            placeholder="e.g. Lahore"
            value={city}
            onChange={(e) => {
              setPage(1);
              setCity(e.target.value);
            }}
          />
          <Select
            label="Category"
            value={category}
            onChange={(e) => {
              setPage(1);
              setCategory(e.target.value);
            }}
            options={CATEGORY_OPTIONS}
          />
          <Input
            label="From date"
            type="date"
            value={from}
            onChange={(e) => {
              setPage(1);
              setFrom(e.target.value);
            }}
          />
          <Input
            label="To date"
            type="date"
            value={to}
            onChange={(e) => {
              setPage(1);
              setTo(e.target.value);
            }}
          />
          <Select
            label="Sort by"
            value={sort}
            onChange={(e) => {
              setPage(1);
              setSort(e.target.value as SearchSort);
            }}
            options={SORT_OPTIONS}
          />
        </div>

        <details className="rounded-xl border border-border bg-surface p-3">
          <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-content-muted">
            Location &amp; Radius Filter (optional)
          </summary>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <Input
              label="Latitude"
              type="number"
              step="any"
              placeholder="31.5204"
              value={latInput}
              onChange={(e) => {
                setPage(1);
                setLatInput(e.target.value);
              }}
            />
            <Input
              label="Longitude"
              type="number"
              step="any"
              placeholder="74.3587"
              value={lngInput}
              onChange={(e) => {
                setPage(1);
                setLngInput(e.target.value);
              }}
            />
            <Input
              label="Radius (km)"
              type="number"
              min="1"
              step="any"
              placeholder="25"
              value={radiusInput}
              onChange={(e) => {
                setPage(1);
                setRadiusInput(e.target.value);
              }}
            />
          </div>
          {geoIncomplete && (
            <p role="alert" className="mt-2 text-xs text-red-500">
              Provide latitude, longitude, and a positive radius (km) together
              to search by location.
            </p>
          )}
        </details>
      </form>

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/40 bg-surface-elevated p-6 text-center"
        >
          <p className="text-sm text-red-500">
            Search is temporarily unavailable. Please try again.
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3"
            onClick={() => void refetch()}
          >
            Retry
          </Button>
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface-elevated p-10 text-center">
          <p className="text-base font-semibold text-content">
            No matching events found
          </p>
          <p className="mt-1 text-sm text-content-muted">
            Try another keyword, broaden your date range, or clear your filters.
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={handleReset}
          >
            Clear all filters
          </Button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-content-muted">
            <span>
              Showing {data.items.length} of {data.total}{" "}
              {data.total === 1 ? "event" : "events"}
            </span>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((ev) => (
              <article
                key={ev.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface-elevated p-5 transition-colors hover:border-brand-500/60"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="neutral">{ev.category}</Badge>
                    <span className="text-xs text-content-muted">
                      {ev.city}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-content">
                    {ev.title}
                  </h2>
                  <p className="text-sm text-content-muted">
                    {ev.venueName ? `${ev.venueName} · ` : ""}
                    {formatLocalDateTime(ev.startsAt)}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                  <span className="text-sm font-semibold text-content">
                    From {formatMoney(ev.minPrice)}
                  </span>
                  <Link
                    to={`/events/${ev.id}`}
                    className="focus-ring rounded text-sm font-medium text-brand-500 hover:underline"
                  >
                    Select seats
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <nav
            aria-label="Search pagination"
            className="flex items-center justify-between border-t border-border pt-4"
          >
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="text-sm text-content-muted">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </nav>
        </>
      )}
    </div>
  );
}

export default SearchPage;
