import React, {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Lock, X } from "lucide-react";
import {
  ErrorCode,
  SeatState,
  UserRole,
  type SeatNode,
  type SeatStateEvent,
} from "@urticketbuddy/contracts";
import { generateGrid } from "@urticketbuddy/venue-engine";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { formatLocalDateTime, formatMoney } from "@/lib/format";
import { queryKeys } from "@/lib/query";
import { useSocket } from "@/lib/socket";
import {
  Badge,
  Button,
  EventPoster,
  Skeleton,
  buttonClasses,
  usePageMeta,
  useToast,
} from "@/components/ui";
import {
  formatHoldCountdown,
  initialSeatMapState,
  seatMapReducer,
  useSeatHoldCartStore,
} from "@/features/seat-map/seatMapReducer";

const SeatMapCanvas = lazy(() => import("@/features/seat-map/SeatMapCanvas"));

interface EventDetailResponse {
  id: string;
  name?: string;
  title?: string;
  description?: string;
  category?: string;
  startTime?: string;
  startsAt?: string;
  venueName?: string;
  city?: string;
  imageUrl?: string | null;
  venue?: {
    name?: string;
    location?: string;
  } | null;
  latitude?: number;
  longitude?: number;
  minPrice?: number;
  ticketTiers?: Array<{
    id?: string;
    name: string;
    priceMinor: number;
    currency?: string;
  }>;
  layout?: {
    seats?: SeatNode[];
    stage?: {
      id?: string;
      label?: string;
      x: number;
      y: number;
      width?: number;
      height?: number;
    };
    stages?: Array<{
      id?: string;
      label?: string;
      x: number;
      y: number;
      width?: number;
      height?: number;
    }>;
  };
}

type IncomingSeatSocketPayload =
  | SeatStateEvent
  | {
      eventId: string;
      seatIds?: string[];
      seatId?: string;
      state: SeatState | "RELEASED";
      userId?: string;
      expiresAt?: number;
    };

export function EventDetailPage() {
  const { eventId = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, accessToken, isAuthenticated } = useAuth();
  const { pushToast } = useToast();
  const setCart = useSeatHoldCartStore((s) => s.setCart);

  const [state, dispatch] = useReducer(seatMapReducer, initialSeatMapState);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const pendingEventsRef = useRef<SeatStateEvent[]>([]);
  const rafRef = useRef<number | null>(null);
  const socketConnectedRef = useRef(false);

  const {
    data: eventDetail,
    isLoading,
    isError: isEventError,
    refetch: refetchEvent,
  } = useQuery({
    queryKey: queryKeys.events.detail(eventId),
    queryFn: () =>
      api.get<EventDetailResponse>(API_ENDPOINTS.events.detail(eventId)),
    enabled: Boolean(eventId),
  });

  const { refetch: refetchSnapshot } = useQuery({
    queryKey: queryKeys.events.seatState(eventId),
    queryFn: async () => {
      const res = await api.get<{
        seats?: Record<string, SeatState>;
        statuses?: Record<string, SeatState>;
        holds?: Record<string, unknown>;
        sold?: string[];
      }>(API_ENDPOINTS.events.seatState(eventId));
      const statuses: Record<string, SeatState> = {
        ...(res.statuses ?? res.seats ?? {}),
      };
      const myHeldSeatIds: string[] = [];
      if (res.holds && typeof res.holds === "object") {
        for (const [seatId, holder] of Object.entries(res.holds)) {
          statuses[seatId] = SeatState.HELD;
          if (
            user?.id &&
            (holder === user.id ||
              (typeof holder === "object" &&
                holder !== null &&
                (holder as { userId?: string }).userId === user.id))
          ) {
            myHeldSeatIds.push(seatId);
          }
        }
      }
      if (Array.isArray(res.sold)) {
        for (const seatId of res.sold) {
          statuses[seatId] = SeatState.SOLD;
        }
      }
      dispatch({
        type: "SNAPSHOT",
        statuses,
        ...(myHeldSeatIds.length > 0 ? { myHeldSeatIds } : {}),
      });
      return statuses;
    },
    enabled: Boolean(eventId),
    refetchInterval: () => (socketConnectedRef.current ? false : 5_000),
  });

  const seats = useMemo<SeatNode[]>(() => {
    if (eventDetail?.layout?.seats && eventDetail.layout.seats.length > 0) {
      return eventDetail.layout.seats;
    }
    return generateGrid({
      sectionId: "FLOOR-A",
      origin: { x: 180, y: 110 },
      rows: 6,
      columns: 12,
      seatWidth: 22,
      gapX: 10,
      gapY: 12,
      aisleColumns: [6],
      aisleWidth: 28,
    });
  }, [eventDetail]);

  const freeSeatsCount = useMemo(() => {
    const heldSet = new Set(state.myHeldSeatIds);
    return seats.filter((s) => {
      if (heldSet.has(s.id)) return false;
      const st =
        s.state === "DISABLED"
          ? SeatState.DISABLED
          : (state.statuses[s.id] ?? SeatState.AVAILABLE);
      return st === SeatState.AVAILABLE;
    }).length;
  }, [seats, state.statuses, state.myHeldSeatIds]);

  const flushSocketBatch = useCallback(() => {
    rafRef.current = null;
    if (pendingEventsRef.current.length === 0) return;
    const batch = pendingEventsRef.current;
    pendingEventsRef.current = [];
    dispatch({ type: "SOCKET_BATCH", events: batch });
  }, []);

  const handleSeatState = useCallback(
    (rawPayload: IncomingSeatSocketPayload) => {
      const normalizedState =
        (rawPayload.state as string) === "RELEASED"
          ? SeatState.AVAILABLE
          : (rawPayload.state as SeatState);

      if (
        rawPayload.userId &&
        user?.id &&
        rawPayload.userId === user.id &&
        normalizedState === SeatState.HELD
      ) {
        return;
      }

      const rawList =
        "seatIds" in rawPayload && Array.isArray(rawPayload.seatIds)
          ? rawPayload.seatIds
          : "seatId" in rawPayload && rawPayload.seatId
            ? [rawPayload.seatId]
            : [];

      for (const seatId of rawList) {
        pendingEventsRef.current.push({
          eventId: rawPayload.eventId,
          seatId,
          state: normalizedState,
          ...(rawPayload.userId ? { userId: rawPayload.userId } : {}),
          ...(rawPayload.expiresAt ? { expiresAt: rawPayload.expiresAt } : {}),
        });
      }

      if (rawList.length > 0 && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(flushSocketBatch);
      }
    },
    [flushSocketBatch, user?.id],
  );

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const { connected } = useSocket({
    eventId,
    enabled: Boolean(eventId && accessToken),
    accessToken,
    onSeatState: handleSeatState,
    onReconnect: () => void refetchSnapshot(),
  });
  socketConnectedRef.current = connected;

  useEffect(() => {
    if (!state.expiresAt) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (state.expiresAt && now >= state.expiresAt) {
        dispatch({ type: "EXPIRE_MY_HOLDS" });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.expiresAt]);

  const tierPrices = useMemo(() => {
    const byId = new Map<string, number>();
    const byName = new Map<string, number>();
    for (const tier of eventDetail?.ticketTiers ?? []) {
      if (tier.id) byId.set(tier.id, tier.priceMinor);
      byName.set(tier.name.toLowerCase(), tier.priceMinor);
    }
    return { byId, byName };
  }, [eventDetail?.ticketTiers]);

  const defaultTierPrice = useMemo(() => {
    const prices = (eventDetail?.ticketTiers ?? [])
      .map((t) => t.priceMinor)
      .filter((p) => Number.isFinite(p) && p >= 0);
    if (prices.length > 0) return Math.min(...prices);
    return eventDetail?.minPrice ?? 5000;
  }, [eventDetail?.minPrice, eventDetail?.ticketTiers]);

  const seatPriceMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const seat of seats) {
      const matched = seat.tierId
        ? (tierPrices.byId.get(seat.tierId) ??
          tierPrices.byName.get(seat.tierId.toLowerCase()))
        : undefined;
      map[seat.id] = matched ?? defaultTierPrice;
    }
    return map;
  }, [seats, tierPrices, defaultTierPrice]);

  const eventCurrency = eventDetail?.ticketTiers?.[0]?.currency ?? "PKR";
  const unitPriceMinor = defaultTierPrice;
  const eventTitle = eventDetail?.title ?? eventDetail?.name ?? "Live Event";
  const resolvedVenueName =
    eventDetail?.venueName ?? eventDetail?.venue?.name ?? "Main Arena";
  const resolvedCity =
    eventDetail?.city ??
    eventDetail?.venue?.location?.split(",").pop()?.trim() ??
    "";
  usePageMeta(
    eventDetail ? `${eventTitle} — Live Seat Map | UrTicketBuddy` : undefined,
    eventDetail
      ? `Select exact seats for ${eventTitle} at ${eventDetail.venueName ?? "Main Arena"} with an atomic 10-minute hold.`
      : undefined,
  );
  const countdown = formatHoldCountdown(state.expiresAt, nowMs);
  const holdProgressPct = state.expiresAt
    ? Math.max(0, Math.min(100, ((state.expiresAt - nowMs) / 600_000) * 100))
    : 100;

  const handleSeatClick = async (seat: SeatNode) => {
    if (!isAuthenticated) {
      pushToast({
        title: "Sign in required",
        description: "Please sign in as a customer to hold seats.",
        variant: "info",
      });
      navigate("/login", { state: { from: location } });
      return;
    }

    if (user && user.role !== UserRole.CUSTOMER) {
      pushToast({
        title: "Customer account required",
        description: `Signed in as ${user.role}. Switch to a customer account to hold and purchase seats.`,
        variant: "warning",
      });
      return;
    }

    const isMine = state.myHeldSeatIds.includes(seat.id);
    if (isMine) {
      dispatch({ type: "RELEASE_SEAT", seatId: seat.id });
      try {
        await api.delete(API_ENDPOINTS.events.seatHold(eventId), {
          body: { seatIds: [seat.id] },
        });
      } catch {
        void refetchSnapshot();
      }
      return;
    }

    const currentStatus =
      seat.state === "DISABLED"
        ? SeatState.DISABLED
        : (state.statuses[seat.id] ?? SeatState.AVAILABLE);
    if (currentStatus !== SeatState.AVAILABLE) return;

    dispatch({ type: "OPTIMISTIC_HOLD", seatId: seat.id });
    try {
      const res = await api.post<{ seatIds: string[]; expiresAt: number }>(
        API_ENDPOINTS.events.seatHold(eventId),
        { seatIds: [seat.id] },
      );
      dispatch({
        type: "HOLD_CONFIRMED",
        seatIds: res.seatIds ?? [seat.id],
        expiresAt: res.expiresAt ?? Date.now() + 10 * 60 * 1000,
      });
    } catch (err) {
      const isAlreadyHeld =
        err instanceof ApiError && err.code === ErrorCode.SEAT_ALREADY_HELD;
      const isAlreadySold =
        err instanceof ApiError && err.code === ErrorCode.SEAT_ALREADY_SOLD;
      const conflictState = isAlreadySold
        ? SeatState.SOLD
        : isAlreadyHeld
          ? SeatState.HELD
          : SeatState.AVAILABLE;

      dispatch({
        type: "HOLD_ROLLBACK",
        seatId: seat.id,
        conflictState,
      });

      if (err instanceof ApiError && err.code === ErrorCode.TOO_MANY_SEATS) {
        pushToast({
          title: "Seat limit reached",
          description: "Maximum seat hold limit reached.",
          variant: "warning",
        });
      } else if (err instanceof ApiError && err.code === ErrorCode.FORBIDDEN) {
        pushToast({
          title: "Customer account required",
          description:
            "Only customer accounts can hold seats. Sign in as a customer to purchase tickets.",
          variant: "warning",
        });
      } else if (isAlreadyHeld || isAlreadySold) {
        pushToast({
          title: "Seat unavailable",
          description: isAlreadySold
            ? `Seat ${seat.id} has already been sold.`
            : `Seat ${seat.id} is already held by another buyer.`,
          variant: "error",
        });
      } else {
        pushToast({
          title: "Could not hold seat",
          description:
            err instanceof Error
              ? err.message
              : "Unable to hold this seat right now. Please try again.",
          variant: "error",
        });
      }
    }
  };

  const handleContinueCheckout = () => {
    const heldPrices: Record<string, number> = {};
    for (const id of state.myHeldSeatIds) {
      heldPrices[id] = seatPriceMap[id] ?? unitPriceMinor;
    }
    setCart({
      eventId,
      eventTitle,
      seatIds: state.myHeldSeatIds,
      unitPriceMinor,
      seatPricesMinor: heldPrices,
      currency: eventCurrency,
      expiresAt: state.expiresAt,
    });
    navigate(`/checkout/${eventId}`);
  };

  if (isLoading) {
    return <Skeleton className="h-[540px] w-full rounded-md" />;
  }

  if (isEventError || !eventDetail) {
    return (
      <div className="ticket-lift mx-auto my-8 max-w-lg">
        <section
          role="alert"
          className="rounded-md border border-l-4 border-border border-l-red-500 bg-surface-elevated p-6"
        >
          <p className="label-mono text-red-600 dark:text-red-400">
            Event Unavailable
          </p>
          <h1 className="heading-xl mt-2 text-2xl text-content">
            Could not load this event
          </h1>
          <p className="mt-2 text-sm text-content-muted">
            The event may have been removed or the server could not be reached.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button size="sm" onClick={() => void refetchEvent()}>
              Retry
            </Button>
            <Link to="/events" className={buttonClasses("secondary", "sm")}>
              Back to Events
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const mapsQuery = encodeURIComponent(
    `${resolvedVenueName} ${resolvedCity}`.trim(),
  );
  const totalMinor = state.myHeldSeatIds.reduce(
    (sum, id) => sum + (seatPriceMap[id] ?? unitPriceMinor),
    0,
  );

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Event Box Office Header */}
      <header className="flex flex-wrap items-center gap-4 border-b border-border-strong pb-5">
        <Link to="/events" className={buttonClasses("ghost", "sm")}>
          &larr; Events
        </Link>

        <EventPoster
          title={eventTitle}
          category={eventDetail?.category}
          imageUrl={eventDetail?.imageUrl}
          seed={eventId}
          compact
          className="hidden sm:block"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {eventDetail?.category && (
              <Badge variant="neutral">{eventDetail.category}</Badge>
            )}
            <Badge variant={connected ? "success" : "neutral"}>
              {connected ? "Live Socket" : "Snapshot"}
            </Badge>
          </div>
          <h1 className="heading-xl mt-1.5 text-2xl text-content sm:text-3xl">
            {eventTitle}
          </h1>
          <p className="mt-0.5 text-sm text-content-muted">
            {resolvedVenueName}
            {resolvedCity ? `, ${resolvedCity}` : ""}
            {eventDetail?.startsAt || eventDetail?.startTime
              ? ` · ${formatLocalDateTime(eventDetail.startsAt ?? eventDetail.startTime ?? "")}`
              : ""}
          </p>
        </div>

        <ol
          aria-label="Checkout steps"
          className="hidden items-center gap-2 font-mono text-xs xl:flex"
        >
          <li className="flex items-center gap-2 font-bold text-content">
            <span className="grid h-6 w-6 place-items-center rounded-sm bg-content text-surface">
              1
            </span>
            Seats
          </li>
          <li className="text-content-muted">——</li>
          <li className="flex items-center gap-2 text-content-muted">
            <span className="grid h-6 w-6 place-items-center rounded-sm border border-border">
              2
            </span>
            Pay
          </li>
          <li className="text-content-muted">——</li>
          <li className="flex items-center gap-2 text-content-muted">
            <span className="grid h-6 w-6 place-items-center rounded-sm border border-border">
              3
            </span>
            Tickets
          </li>
        </ol>

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
          target="_blank"
          rel="noreferrer"
          className={buttonClasses("secondary", "sm")}
        >
          Get Directions
        </a>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-4">
          {eventDetail?.imageUrl && (
            <div className="overflow-hidden rounded-md border border-border bg-surface-elevated">
              <img
                src={eventDetail.imageUrl}
                alt={eventTitle}
                className="h-52 w-full object-cover sm:h-64"
              />
            </div>
          )}
          {/* Legend Strip */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-border bg-surface-elevated px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-seat-available" />
              Available
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-seat-held" />
              Held
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-seat-sold" />
              Sold
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-seat-disabled" />
              Unavailable
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-content ring-2 ring-content ring-offset-2 ring-offset-surface-elevated" />
              Your pick
            </span>
            <span className="ml-auto font-mono text-xs text-content-muted tabular">
              <strong className="text-content">{freeSeatsCount}</strong> seats
              free
            </span>
          </div>

          <Suspense
            fallback={<Skeleton className="h-[480px] w-full rounded-md" />}
          >
            <SeatMapCanvas
              seats={seats}
              statuses={state.statuses}
              myHeldSeatIds={state.myHeldSeatIds}
              stage={eventDetail?.layout?.stage}
              stages={eventDetail?.layout?.stages}
              onSeatClick={(seat) => void handleSeatClick(seat)}
            />
          </Suspense>

          <iframe
            title="Venue location map"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            src={
              env.VITE_GOOGLE_MAPS_KEY
                ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(env.VITE_GOOGLE_MAPS_KEY)}&q=${mapsQuery}`
                : `https://maps.google.com/maps?q=${mapsQuery}&output=embed`
            }
            className="h-56 w-full rounded-md border border-border"
          />
        </div>

        {/* Sticky Notched Cart Stub */}
        <aside
          aria-label="Selected seats"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <div className="ticket-lift">
            <div
              className="ticket-notch-y overflow-hidden rounded-md border border-border bg-surface-elevated"
              style={
                { "--notch-y": "calc(100% - 148px)" } as React.CSSProperties
              }
            >
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <h2 className="font-display text-lg font-extrabold text-content">
                  Selected Seats ({state.myHeldSeatIds.length})
                </h2>
                <span className="font-mono text-xs text-content-muted tabular">
                  <strong className="text-content">
                    {state.myHeldSeatIds.length}
                  </strong>{" "}
                  / 6
                </span>
              </div>

              {state.expiresAt && !countdown.expired && (
                <div className="border-b border-ink-line bg-ink px-5 py-3 text-paper">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span>Held for you</span>
                    <strong className="tabular text-brand-400">
                      {countdown.label}
                    </strong>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-sm bg-ink-line">
                    <div
                      className="h-full bg-accent-fill transition-[width] duration-1000 ease-linear"
                      style={{ width: `${holdProgressPct}%` }}
                    />
                  </div>
                </div>
              )}

              {state.myHeldSeatIds.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <div
                    aria-hidden="true"
                    className="mx-auto mb-3 flex w-max items-center gap-2"
                  >
                    <span className="h-3 w-3 rounded-full bg-seat-available" />
                    <span className="h-3 w-3 rounded-full bg-seat-available" />
                    <span className="h-3 w-3 rounded-full bg-content ring-2 ring-content ring-offset-2 ring-offset-surface-elevated" />
                  </div>
                  <p className="text-sm font-bold text-content">
                    Tap a green seat
                  </p>
                  <p className="mt-1 text-xs text-content-muted">
                    Click any available seat on the map to place a 10-minute
                    atomic hold.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border px-5">
                  {state.myHeldSeatIds.map((seatId) => (
                    <li
                      key={seatId}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-bold text-content">
                          {seatId}
                        </p>
                        <p className="font-mono text-xs text-content-muted tabular">
                          {formatMoney(
                            seatPriceMap[seatId] ?? unitPriceMinor,
                            eventCurrency,
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${seatId}`}
                        onClick={() =>
                          void handleSeatClick({
                            id: seatId,
                            x: 0,
                            y: 0,
                            rotation: 0,
                            sectionId: "",
                            row: "",
                            number: "",
                          })
                        }
                        className="focus-ring inline-flex items-center gap-1 rounded-sm px-2 py-1 font-mono text-xs text-red-600 hover:bg-red-500/10 dark:text-red-400"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="perforation-x mx-5 my-2" />

              <div className="px-5 pb-5 pt-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-content">
                    Total
                  </span>
                  <span className="display-xl tabular text-3xl text-content">
                    {formatMoney(totalMinor, eventCurrency)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-content-muted">
                  Final price shown upfront. No hidden fees at checkout.
                </p>

                <Button
                  size="lg"
                  className="mt-4 w-full"
                  disabled={state.myHeldSeatIds.length === 0}
                  onClick={handleContinueCheckout}
                >
                  {state.myHeldSeatIds.length === 0
                    ? "Pick a seat to continue"
                    : "Continue to Checkout"}
                </Button>

                <p className="mt-3 flex items-center gap-2 text-xs text-content-muted">
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Seats stay locked for 10 minutes while you pay.</span>
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile sticky checkout bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-border-strong bg-surface-elevated p-3 lg:hidden">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs text-content-muted tabular">
              {state.myHeldSeatIds.length} seats held
            </p>
            <p className="font-display text-lg font-extrabold text-content tabular">
              {formatMoney(totalMinor)}
            </p>
          </div>
          <Button
            disabled={state.myHeldSeatIds.length === 0}
            onClick={handleContinueCheckout}
          >
            Continue to Checkout
          </Button>
        </div>
      </div>
    </div>
  );
}

export default EventDetailPage;
