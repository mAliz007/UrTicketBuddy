import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { SearchSort } from "@urticketbuddy/contracts";
import {
  Button,
  EventPoster,
  Input,
  Select,
  Skeleton,
  buttonClasses,
  formatDateStamp,
} from "@/components/ui";
import { formatMoney } from "@/lib/format";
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
  const [defaultUpcomingFrom] = useState(() => new Date().toISOString());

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
      from: from || defaultUpcomingFrom,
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
      <header className="space-y-2 border-b border-border-strong pb-6">
        <p className="eyebrow">Directory &amp; Geo Lookup</p>
        <h1 className="display-xl text-4xl text-content sm:text-5xl">
          Search Events
        </h1>
        <p className="text-sm text-content-muted">
          Find live events by keyword, city, category, date range, or distance.
        </p>
      </header>

      <form
        onSubmit={handleFilterFormSubmit}
        className="space-y-4 rounded-md border border-border bg-surface-elevated p-5"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <SearchBar
            value={queryInput}
            onChange={setQueryInput}
            onSubmit={handleSubmitSearch}
            onSelectSuggestion={(item) => handleSubmitSearch(item.title)}
          />
          <Button type="submit" className="h-11 shrink-0">
            Search
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handleReset}
            className="h-11 shrink-0"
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

        <details className="rounded border border-border bg-surface p-3.5">
          <summary className="cursor-pointer font-mono text-xs font-medium uppercase tracking-label text-content-muted hover:text-content">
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
              unit="km"
              value={radiusInput}
              onChange={(e) => {
                setPage(1);
                setRadiusInput(e.target.value);
              }}
            />
          </div>
          {geoIncomplete && (
            <p
              role="alert"
              className="mt-2 text-xs font-medium text-red-600 dark:text-red-400"
            >
              Provide latitude, longitude, and a positive radius (km) together
              to search by location.
            </p>
          )}
        </details>
      </form>

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-88 w-full rounded-md" />
          <Skeleton className="h-88 w-full rounded-md" />
          <Skeleton className="h-88 w-full rounded-md" />
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="rounded-md border border-l-4 border-border border-l-red-500 bg-surface-elevated p-6 text-left"
        >
          <p className="text-sm font-medium text-red-600 dark:text-red-400">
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
        <div className="flex flex-col items-center rounded-md border border-dashed border-border bg-surface-elevated p-12 text-center">
          <div
            aria-hidden="true"
            className="ticket-notch-y mb-4 grid h-14 w-20 place-items-center rounded-sm border-2 border-dashed border-border font-mono text-xs text-content-muted"
            style={{ "--notch": "6px" } as React.CSSProperties}
          >
            — —
          </div>
          <p className="text-base font-bold text-content">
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
          <div className="flex items-center justify-between border-b border-border pb-3 font-mono text-xs uppercase tracking-label text-content-muted tabular">
            <span>
              Showing {data.items.length} of {data.total}{" "}
              {data.total === 1 ? "event" : "events"}
            </span>
            <span>Sort: {sort}</span>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((ev) => {
              const stamp = formatDateStamp(ev.startsAt);
              return (
                <article
                  key={ev.id}
                  className="ticket-lift group transition-transform duration-200 hover:-translate-y-1"
                >
                  <div
                    className="ticket-notch-y flex h-full flex-col overflow-hidden rounded-md border border-border bg-surface-elevated"
                    style={{ "--notch-y": "208px" } as React.CSSProperties}
                  >
                    <EventPoster
                      title={ev.title}
                      category={ev.category}
                      subtitle={ev.city}
                      imageUrl={(ev as { imageUrl?: string }).imageUrl}
                      seed={ev.id}
                    />

                    <div className="flex flex-1 gap-4 p-5 pb-4">
                      <div className="w-12 shrink-0 border-r border-border pr-3 text-center">
                        <p className="font-mono text-[11px] font-bold text-accent">
                          {stamp.month}
                        </p>
                        <p className="display-xl tabular mt-0.5 text-[28px] text-content">
                          {stamp.day}
                        </p>
                        <p className="font-mono text-[11px] text-content-muted">
                          {stamp.weekday}
                        </p>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <h2 className="truncate font-display text-lg font-extrabold text-content">
                          {ev.title}
                        </h2>
                        <p className="truncate text-sm text-content-muted">
                          {ev.venueName ? `${ev.venueName} · ` : ""}
                          {ev.city}
                        </p>
                        <p className="font-mono text-xs text-content-muted">
                          Starts {stamp.time}
                        </p>
                      </div>
                    </div>

                    <div className="perforation-x mx-5" />

                    <div className="flex items-center justify-between gap-3 p-5 pt-4">
                      <div>
                        <p className="label-mono">From</p>
                        <p className="tabular font-display text-lg font-extrabold text-content">
                          {formatMoney(ev.minPrice)}
                        </p>
                      </div>
                      <Link
                        to={`/events/${ev.id}`}
                        className={buttonClasses("primary", "sm")}
                      >
                        Select seats
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <nav
            aria-label="Search pagination"
            className="flex items-center justify-between border-t border-border-strong pt-5"
          >
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="font-mono text-xs uppercase tracking-label text-content-muted tabular">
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
