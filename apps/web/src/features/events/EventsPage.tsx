import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import {
  Button,
  EventPoster,
  Input,
  Skeleton,
  buttonClasses,
  formatDateStamp,
} from "@/components/ui";
import { formatMoney } from "@/lib/format";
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
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-strong pb-6">
        <div className="space-y-2">
          <p className="eyebrow">Box Office Schedule</p>
          <h1 className="display-xl text-4xl text-content sm:text-5xl">
            Browse Events
          </h1>
          <p className="text-sm text-content-muted">
            Discover published live concerts, sports, conferences, and shows.
          </p>
        </div>
        <Link to="/search" className={buttonClasses("secondary", "sm")}>
          <Search className="h-4 w-4" aria-hidden="true" />
          Advanced Search
        </Link>
      </header>

      <form
        onSubmit={handleApply}
        className="grid gap-4 rounded-md border border-border bg-surface-elevated p-4 sm:grid-cols-2 lg:grid-cols-4"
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
          <Button type="submit" className="h-11 flex-1">
            Apply
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="h-11"
            onClick={handleReset}
          >
            Reset
          </Button>
        </div>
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
        <div className="flex flex-col items-center rounded-md border border-dashed border-border bg-surface-elevated p-12 text-center">
          <div
            aria-hidden="true"
            className="ticket-notch-y mb-4 grid h-14 w-20 place-items-center rounded-sm border-2 border-dashed border-border font-mono text-xs text-content-muted"
            style={{ "--notch": "6px" } as React.CSSProperties}
          >
            — —
          </div>
          <p className="text-base font-bold text-content">
            No published events found
          </p>
          <p className="mt-1 text-sm text-content-muted">
            Try clearing your filters or searching a different date range.
          </p>
        </div>
      ) : (
        <>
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
                      imageUrl={ev.imageUrl}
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
                          {ev.venueName} · {ev.city}
                        </p>
                        <p className="font-mono text-xs text-content-muted">
                          Starts {stamp.time}
                        </p>
                      </div>
                    </div>

                    <div className="perforation-x mx-5" />

                    <div className="flex items-center justify-between gap-3 p-5 pt-4">
                      <div>
                        <p className="label-mono">Starting at</p>
                        <p className="tabular font-display text-lg font-extrabold text-content">
                          {ev.minPrice !== undefined
                            ? formatMoney(ev.minPrice)
                            : "View tiers"}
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
            aria-label="Pagination"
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

export default EventsPage;
