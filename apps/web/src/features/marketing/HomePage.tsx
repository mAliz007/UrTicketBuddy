import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Lock, QrCode, Repeat } from "lucide-react";
import { Badge, Skeleton } from "@/components/ui";
import { formatLocalDateTime, formatMoney } from "@/lib/format";
import { HeroShowcase } from "./HeroShowcase";
import { useFeaturedEvents } from "./useFeaturedEvents";

export function HomePage() {
  const { data: featured, isLoading, isError } = useFeaturedEvents();

  return (
    <div className="space-y-16">
      {/* Hero */}
      <section className="grid items-center gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          <Badge variant="brand">High-Concurrency Ticketing</Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-content sm:text-5xl">
            Live seats, zero double-bookings.
          </h1>
          <p className="max-w-xl text-base text-content-muted sm:text-lg">
            Reserve exact seats in real time with atomic Redis locks, enter with
            time-decaying dynamic QR tickets, and trade safely on a 110%
            price-capped resale marketplace.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/events"
              className="focus-ring inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Browse Events
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/partners"
              className="focus-ring inline-flex items-center rounded-lg border border-border bg-surface-elevated px-5 py-2.5 text-sm font-semibold text-content hover:bg-surface-muted"
            >
              Become a Venue Partner
            </Link>
          </div>
        </div>

        <HeroShowcase />
      </section>

      {/* Featured Events Carousel / Grid */}
      <section aria-labelledby="featured-events-heading" className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="featured-events-heading"
            className="text-2xl font-bold text-content"
          >
            Featured Events
          </h2>
          <Link
            to="/events"
            className="focus-ring rounded text-sm font-medium text-brand-500 hover:underline"
          >
            View all events
          </Link>
        </div>

        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-2xl" />
          </div>
        ) : isError ? (
          <p role="alert" className="text-sm text-red-500">
            Unable to load featured events right now.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((event) => (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface-elevated p-5 transition-colors hover:border-brand-500/60"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="neutral">{event.category}</Badge>
                    <span className="text-xs text-content-muted">
                      {event.city}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-content">
                    {event.title}
                  </h3>
                  <p className="text-sm text-content-muted">
                    {event.venueName ?? "Venue TBA"} &middot;{" "}
                    {formatLocalDateTime(event.startsAt)}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                  <span className="text-sm font-semibold text-content">
                    {event.minPrice !== undefined
                      ? `From ${formatMoney(event.minPrice)}`
                      : "View tiers"}
                  </span>
                  <Link
                    to={`/events/${event.id}`}
                    className="focus-ring rounded text-sm font-medium text-brand-500 hover:underline"
                  >
                    Select seats
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Platform Guarantees */}
      <section aria-labelledby="platform-pillars" className="space-y-6">
        <h2 id="platform-pillars" className="text-2xl font-bold text-content">
          Built for peak on-sale drops
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface-elevated p-6">
            <Lock className="h-6 w-6 text-brand-500" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-content">
              Atomic Seat Locks
            </h3>
            <p className="mt-1 text-sm text-content-muted">
              Redis + Lua 10-minute holds broadcast live over Socket.io so two
              buyers never claim the same seat.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface-elevated p-6">
            <QrCode className="h-6 w-6 text-brand-500" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-content">
              Dynamic QR Entry
            </h3>
            <p className="mt-1 text-sm text-content-muted">
              HMAC-SHA256 tokens rotate every 30 seconds to stop screenshot
              fraud at the venue gate.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface-elevated p-6">
            <Repeat className="h-6 w-6 text-brand-500" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-content">
              Capped 110% Resale
            </h3>
            <p className="mt-1 text-sm text-content-muted">
              Fan-to-fan transfers are price-capped at 110% of face value and
              rotate ticket keys on purchase.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
