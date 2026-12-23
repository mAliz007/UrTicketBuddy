import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import {
  Badge,
  EventPoster,
  SegmentedControl,
  Skeleton,
  buttonClasses,
  formatDateStamp,
} from "@/components/ui";
import { formatMoney } from "@/lib/format";
import { HeroShowcase } from "./HeroShowcase";
import { useFeaturedEvents } from "./useFeaturedEvents";

const MARQUEE_ITEMS = [
  "Atomic 10-minute seat holds",
  "30-second rotating dynamic QR",
  "Resale strictly capped at 110%",
  "Zero double-bookings at peak drops",
  "Parametric 60 FPS venue maps",
];

export function HomePage() {
  const { data: featured, isLoading, isError } = useFeaturedEvents();
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  const categoryOptions = useMemo(() => {
    const unique = Array.from(
      new Set(featured.map((e) => e.category).filter(Boolean)),
    );
    return [
      { value: "ALL", label: "All" },
      ...unique.map((cat) => ({ value: cat, label: cat })),
    ];
  }, [featured]);

  const visibleFeatured = useMemo(() => {
    if (selectedCategory === "ALL") return featured;
    return featured.filter((e) => e.category === selectedCategory);
  }, [featured, selectedCategory]);

  const primaryEvent = featured[0];

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* Hero — 7/5 editorial grid with tilted ink ticket stub */}
      <section className="grid items-center gap-10 border-b border-border pb-14 lg:grid-cols-12 lg:gap-12 lg:pb-18">
        <div className="animate-fade-up space-y-6 lg:col-span-7">
          <p className="eyebrow">Fair tickets · Real seats</p>

          <h1 className="display-xl text-[46px] text-content sm:text-[68px] xl:text-[78px]">
            Live seats, zero{" "}
            <span className="relative inline-block">
              double-bookings.
              <svg
                aria-hidden="true"
                viewBox="0 0 260 14"
                preserveAspectRatio="none"
                className="pointer-events-none absolute -bottom-1.5 left-0 h-3 w-full"
              >
                <path
                  d="M2 10c65-7 165-8 256-3"
                  stroke="#FF4F14"
                  strokeWidth="5"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p className="max-w-[540px] text-base leading-relaxed text-content-muted sm:text-lg">
            Choose your exact seat on a live map. We hold it for{" "}
            <strong className="font-semibold text-content">10 minutes</strong>{" "}
            while you pay, issue a QR pass that rotates every{" "}
            <strong className="font-semibold text-content">30 seconds</strong>,
            and enforce a hard{" "}
            <strong className="font-semibold text-content">110% cap</strong> on
            fan-to-fan resale.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link to="/events" className={buttonClasses("primary", "lg")}>
              Browse Events
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/partners" className={buttonClasses("secondary", "lg")}>
              Become a Venue Partner
            </Link>
          </div>

          <dl className="grid max-w-lg grid-cols-3 border-t border-border-strong pt-4">
            <div className="border-r border-border pr-4">
              <dt className="label-mono">Seat hold</dt>
              <dd className="display-xl tabular mt-1.5 text-3xl text-content sm:text-4xl">
                10
                <span className="text-base font-bold tracking-normal">min</span>
              </dd>
            </div>
            <div className="border-r border-border px-4">
              <dt className="label-mono">QR rotates</dt>
              <dd className="display-xl tabular mt-1.5 text-3xl text-content sm:text-4xl">
                30
                <span className="text-base font-bold tracking-normal">sec</span>
              </dd>
            </div>
            <div className="pl-4">
              <dt className="label-mono">Resale cap</dt>
              <dd className="display-xl tabular mt-1.5 text-3xl text-content sm:text-4xl">
                110
                <span className="text-base font-bold tracking-normal">%</span>
              </dd>
            </div>
          </dl>
        </div>

        {/* Hero Ticket Stub housing live 3D / SVG seat showcase */}
        <div className="relative lg:col-span-5">
          <div
            aria-hidden="true"
            className="absolute inset-x-4 top-5 h-full rotate-[3.5deg] rounded-md border border-border bg-surface-muted"
          />
          <div className="ticket-lift relative rotate-[-1.25deg]">
            <div
              className="ticket-notch-y overflow-hidden rounded-md border border-ink-line bg-ink text-paper"
              style={{ "--notch-y": "64%" } as React.CSSProperties}
            >
              <div className="flex items-center justify-between px-4 pt-3.5 font-mono text-[11px]">
                <span className="inline-flex items-center gap-2 text-paper">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 animate-blink rounded-full bg-seat-available"
                  />
                  LIVE ARENA · SEC P2
                </span>
                <span className="text-paper-dim">60 FPS MAP</span>
              </div>

              <div className="p-3">
                <HeroShowcase />
              </div>

              <div className="perforation-x-ink mx-4" />

              <div className="grid grid-cols-[1fr_auto] gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] uppercase tracking-label text-brand-400">
                    Admit one
                  </p>
                  <p className="mt-0.5 truncate font-display text-lg font-extrabold text-paper">
                    {primaryEvent?.title ?? "Synthwave Arena Tour 2026"}
                  </p>
                  <p className="truncate text-xs text-paper-dim">
                    {primaryEvent?.venueName ?? "Alhamra Open Arena"} ·{" "}
                    {primaryEvent?.city ?? "Live Drop"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[11px] text-paper-dim">ROW 07</p>
                  <p className="display-xl tabular text-3xl text-paper">14</p>
                </div>
                <div className="col-span-2 pt-1">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-paper">Atomic hold lock</span>
                    <span className="tabular font-bold text-brand-400">
                      09:42
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-sm bg-ink-line">
                    <div className="h-full w-[94%] bg-accent-fill" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vermilion Box Office marquee band */}
      <div className="-mx-4 overflow-hidden border-y-2 border-ink bg-accent-fill py-3 text-accent-ink sm:-mx-6">
        <div className="flex w-max animate-marquee gap-8 whitespace-nowrap font-mono text-xs font-bold uppercase tracking-label">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <React.Fragment key={`${item}-${idx}`}>
              <span>{item}</span>
              <span aria-hidden="true">✶</span>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Featured Events — Notched Event Ticket Cards */}
      <section aria-labelledby="featured-events-heading" className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Selling now</p>
            <h2
              id="featured-events-heading"
              className="heading-xl mt-2 text-3xl text-content sm:text-4xl"
            >
              Featured Events
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {categoryOptions.length > 2 && (
              <SegmentedControl
                ariaLabel="Filter featured events by category"
                options={categoryOptions}
                value={selectedCategory}
                onChange={setSelectedCategory}
              />
            )}
            <Link
              to="/events"
              className="focus-ring link-draw rounded-sm text-sm font-semibold text-accent"
            >
              View all events &rarr;
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-88 w-full rounded-md" />
            <Skeleton className="h-88 w-full rounded-md" />
            <Skeleton className="h-88 w-full rounded-md" />
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="rounded-md border border-l-4 border-border border-l-red-500 bg-surface-elevated p-5 text-sm text-red-600 dark:text-red-400"
          >
            Unable to load featured events right now.
          </div>
        ) : visibleFeatured.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-surface-elevated p-10 text-center">
            <p className="text-sm font-semibold text-content">
              No featured events in this category yet.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleFeatured.map((event) => {
              const stamp = formatDateStamp(event.startsAt);
              return (
                <article
                  key={event.id}
                  className="ticket-lift group transition-transform duration-200 hover:-translate-y-1"
                >
                  <div
                    className="ticket-notch-y flex h-full flex-col overflow-hidden rounded-md border border-border bg-surface-elevated"
                    style={{ "--notch-y": "208px" } as React.CSSProperties}
                  >
                    <EventPoster
                      title={event.title}
                      category={event.category}
                      subtitle={event.city}
                      imageUrl={event.imageUrl}
                      seed={event.id}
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
                        <h3 className="truncate font-display text-lg font-extrabold text-content">
                          {event.title}
                        </h3>
                        <p className="truncate text-sm text-content-muted">
                          {event.venueName ?? "Venue TBA"} · {event.city}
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
                          {event.minPrice !== undefined
                            ? formatMoney(event.minPrice)
                            : "View tiers"}
                        </p>
                      </div>
                      <Link
                        to={`/events/${event.id}`}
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
        )}
      </section>

      {/* Platform Guarantees — Editorial 01 / 02 / 03 hairline grid */}
      <section aria-labelledby="platform-pillars" className="space-y-8">
        <div>
          <p className="eyebrow">How it works</p>
          <h2
            id="platform-pillars"
            className="heading-xl mt-2 max-w-2xl text-3xl text-content sm:text-4xl"
          >
            Built for peak on-sale drops
          </h2>
        </div>

        <div className="grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-3">
          <div className="flex flex-col justify-between bg-surface-elevated p-6">
            <div>
              <div className="flex items-baseline justify-between">
                <span
                  aria-hidden="true"
                  className="display-xl text-5xl"
                  style={{
                    WebkitTextStroke: "1.5px rgb(var(--color-content))",
                    color: "transparent",
                  }}
                >
                  01
                </span>
                <Badge variant="neutral">10:00 Hold</Badge>
              </div>
              <h3 className="mt-5 text-lg font-extrabold text-content">
                Atomic Seat Locks
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-content-muted">
                Redis + Lua 10-minute holds broadcast live over Socket.io so two
                buyers never claim the same seat.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between rounded-sm bg-ink px-3.5 py-2.5 font-mono text-xs text-paper">
              <span className="text-paper-dim">HOLD TIMER</span>
              <span className="tabular font-bold text-brand-400">09:59</span>
            </div>
          </div>

          <div className="flex flex-col justify-between bg-surface-elevated p-6">
            <div>
              <div className="flex items-baseline justify-between">
                <span
                  aria-hidden="true"
                  className="display-xl text-5xl"
                  style={{
                    WebkitTextStroke: "1.5px rgb(var(--color-content))",
                    color: "transparent",
                  }}
                >
                  02
                </span>
                <Badge variant="neutral">30s Window</Badge>
              </div>
              <h3 className="mt-5 text-lg font-extrabold text-content">
                Dynamic QR Entry
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-content-muted">
                HMAC-SHA256 tokens rotate every 30 seconds to stop screenshot
                fraud at the venue gate.
              </p>
            </div>
            <div className="mt-6 space-y-1.5 rounded-sm border border-border bg-surface px-3.5 py-2.5">
              <div className="flex justify-between font-mono text-[11px] text-content-muted">
                <span>HKDF WINDOW</span>
                <span className="tabular font-bold text-content">18s</span>
              </div>
              <div className="flex gap-0.5" aria-hidden="true">
                {Array.from({ length: 18 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 flex-1 rounded-[1px] ${
                      idx < 11 ? "bg-content" : "bg-border"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between bg-surface-elevated p-6">
            <div>
              <div className="flex items-baseline justify-between">
                <span
                  aria-hidden="true"
                  className="display-xl text-5xl"
                  style={{
                    WebkitTextStroke: "1.5px rgb(var(--color-content))",
                    color: "transparent",
                  }}
                >
                  03
                </span>
                <Badge variant="success">Max 110%</Badge>
              </div>
              <h3 className="mt-5 text-lg font-extrabold text-content">
                Capped 110% Resale
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-content-muted">
                Fan-to-fan transfers are price-capped at 110% of face value and
                rotate ticket keys on purchase.
              </p>
            </div>
            <div className="mt-6 space-y-1.5 rounded-sm border border-border bg-surface px-3.5 py-2.5">
              <div className="flex h-2 overflow-hidden rounded-[1px]">
                <div className="w-[78%] bg-content/25" />
                <div
                  className="flex-1"
                  style={{
                    background:
                      "repeating-linear-gradient(135deg, #FF4F14 0 5px, #C93508 5px 10px)",
                  }}
                />
              </div>
              <div className="flex justify-between font-mono text-[11px] text-content-muted">
                <span>FACE 100%</span>
                <span className="font-bold text-accent">CEILING 110%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* High-contrast Resale & Organizer Split Band */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="dot-grid-ink flex flex-col justify-between rounded-md border border-ink-line bg-ink p-8 text-paper">
          <div>
            <p className="eyebrow text-brand-400">Fan-to-Fan Resale</p>
            <h2 className="heading-xl mt-3 text-3xl text-paper">
              Plans changed? Resell fairly at up to 110%.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-paper-dim">
              Every resale purchase invalidates the seller&apos;s cryptographic
              seed and issues a fresh rotating QR straight into the buyer&apos;s
              wallet.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/resale" className={buttonClasses("primary", "md")}>
              Browse Resale Market
            </Link>
            <Link
              to="/faq"
              className="focus-ring inline-flex h-10 items-center rounded border border-paper px-4 text-sm font-semibold text-paper hover:bg-paper hover:text-ink"
            >
              Read Cap Policy
            </Link>
          </div>
        </div>

        <div className="dot-grid flex flex-col justify-between rounded-md border border-border-strong bg-surface-elevated p-8">
          <div>
            <p className="eyebrow">For Organizers</p>
            <h2 className="heading-xl mt-3 text-3xl text-content">
              Draft your entire venue in one afternoon.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-content-muted">
              Generate orthogonal grids, curved arena arcs, table clusters, and
              obstructions at 60 FPS, then publish with turnstile gate accounts
              built in.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/organizer" className={buttonClasses("ink", "md")}>
              Open Venue Studio
            </Link>
            <Link to="/partners" className={buttonClasses("secondary", "md")}>
              Partner Overview
            </Link>
          </div>
        </div>
      </section>

      {/* Persistent Mobile Sticky CTA */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2 border-t-2 border-border-strong bg-surface-elevated px-4 py-2.5 sm:hidden">
        <span className="font-mono text-xs font-bold uppercase tracking-label text-content">
          Live Drops
        </span>
        <div className="flex items-center gap-2">
          <Link to="/resale" className={buttonClasses("secondary", "sm")}>
            Resale
          </Link>
          <Link to="/events" className={buttonClasses("primary", "sm")}>
            Browse Events
          </Link>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
