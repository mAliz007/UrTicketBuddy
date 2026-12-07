import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { Badge, Button, Input, Skeleton } from "@/components/ui";
import { formatLocalDateTime, formatMoney } from "@/lib/format";
import { usePublicEvents } from "./eventsApi";

export function EventsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const pageSize = 9;
  const { data, isLoading, isError, refetch } = usePublicEvents({
    q: appliedQuery,
    from: fromDate || undefined,
    to: toDate || undefined,
    page,
    pageSize,
  });

  const handleApply = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setAppliedQuery(searchInput);
  };

  const handleReset = () => {
    setSearchInput("");
    setAppliedQuery("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-content">
            Browse Events
          </h1>
          <p className="mt-1 text-sm text-content-muted">
            Discover published live concerts, sports, conferences, and shows.
          </p>
        </div>
        <Link
          to="/search"
          className="focus-ring inline-flex items-center gap-2 rounded-lg border border-border bg-surface-elevated px-4 py-2 text-sm font-medium text-content hover:bg-surface-muted"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          Advanced Search
        </Link>
      </header>

      <form
        onSubmit={handleApply}
        className="grid gap-4 rounded-2xl border border-border bg-surface-elevated p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Input
          label="Search events"
          placeholder="Artist, title, or keyword"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <Input
          label="From date"
          type="date"
          value={fromDate}
          onChange={(e) => {
            setPage(1);
            setFromDate(e.target.value);
          }}
        />
        <Input
          label="To date"
          type="date"
          value={toDate}
          onChange={(e) => {
            setPage(1);
            setToDate(e.target.value);
          }}
        />
        <div className="flex items-end gap-2">
          <Button type="submit" className="flex-1">
            Apply
          </Button>
          <Button type="button" variant="secondary" onClick={handleReset}>
            Reset
          </Button>
        </div>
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
            Failed to load events. Please try again.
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
            No published events found
          </p>
          <p className="mt-1 text-sm text-content-muted">
            Try clearing your filters or searching a different date range.
          </p>
        </div>
      ) : (
        <>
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
                    {ev.venueName} &middot; {formatLocalDateTime(ev.startsAt)}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                  <span className="text-sm font-semibold text-content">
                    {ev.minPrice !== undefined
                      ? `From ${formatMoney(ev.minPrice)}`
                      : "View tiers"}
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
            aria-label="Pagination"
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

export default EventsPage;
