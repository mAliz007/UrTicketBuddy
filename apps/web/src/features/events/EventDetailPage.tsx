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
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ErrorCode,
  SeatState,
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
import { Badge, Button, Skeleton, useToast } from "@/components/ui";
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
  startTime?: string;
  startsAt?: string;
  venueName?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  minPrice?: number;
  layout?: { seats?: SeatNode[] };
}

export function EventDetailPage() {
  const { eventId = "" } = useParams();
  const navigate = useNavigate();
  const { accessToken, isAuthenticated } = useAuth();
  const { pushToast } = useToast();
  const setCart = useSeatHoldCartStore((s) => s.setCart);

  const [state, dispatch] = useReducer(seatMapReducer, initialSeatMapState);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const pendingEventsRef = useRef<SeatStateEvent[]>([]);
  const rafRef = useRef<number | null>(null);

  const { data: eventDetail, isLoading } = useQuery({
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
      }>(API_ENDPOINTS.events.seatState(eventId));
      const statuses = res.statuses ?? res.seats ?? {};
      dispatch({ type: "SNAPSHOT", statuses });
      return statuses;
    },
    enabled: Boolean(eventId),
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

  const flushSocketBatch = useCallback(() => {
    rafRef.current = null;
    if (pendingEventsRef.current.length === 0) return;
    const batch = pendingEventsRef.current;
    pendingEventsRef.current = [];
    dispatch({ type: "SOCKET_BATCH", events: batch });
  }, []);

  const handleSeatState = useCallback(
    (payload: SeatStateEvent) => {
      pendingEventsRef.current.push(payload);
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(flushSocketBatch);
      }
    },
    [flushSocketBatch],
  );

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const { connected } = useSocket({
    eventId,
    enabled: Boolean(eventId),
    accessToken,
    onSeatState: handleSeatState,
    onReconnect: () => void refetchSnapshot(),
  });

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

  const unitPriceMinor = eventDetail?.minPrice ?? 5000;
  const eventTitle = eventDetail?.title ?? eventDetail?.name ?? "Live Event";
  const countdown = formatHoldCountdown(state.expiresAt, nowMs);

  const handleSeatClick = async (seat: SeatNode) => {
    if (!isAuthenticated) {
      pushToast({
        title: "Sign in required",
        description: "Please sign in as a customer to hold seats.",
        variant: "info",
      });
      navigate("/login");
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
        // Re-sync snapshot if release failed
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
      dispatch({
        type: "HOLD_ROLLBACK",
        seatId: seat.id,
        conflictState: SeatState.HELD,
      });
      const msg =
        err instanceof ApiError && err.code === ErrorCode.TOO_MANY_SEATS
          ? "Maximum seat hold limit reached."
          : `Seat ${seat.id} is already held by another buyer.`;
      pushToast({
        title: "Seat unavailable",
        description: msg,
        variant: "error",
      });
    }
  };

  const handleContinueCheckout = () => {
    setCart({
      eventId,
      eventTitle,
      seatIds: state.myHeldSeatIds,
      unitPriceMinor,
      expiresAt: state.expiresAt,
    });
    navigate(`/checkout/${eventId}`);
  };

  if (isLoading) {
    return <Skeleton className="h-[540px] w-full rounded-2xl" />;
  }

  const mapsQuery = encodeURIComponent(
    `${eventDetail?.venueName ?? eventTitle} ${eventDetail?.city ?? ""}`.trim(),
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-extrabold text-content">
              {eventTitle}
            </h1>
            <Badge variant={connected ? "success" : "neutral"}>
              {connected ? "Live" : "Snapshot"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-content-muted">
            {eventDetail?.venueName ?? "Main Arena"}
            {eventDetail?.startsAt || eventDetail?.startTime
              ? ` · ${formatLocalDateTime(eventDetail.startsAt ?? eventDetail.startTime ?? "")}`
              : ""}
          </p>
        </div>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
          target="_blank"
          rel="noreferrer"
          className="focus-ring rounded-lg border border-border bg-surface-elevated px-3 py-2 text-xs font-medium text-content hover:bg-surface-muted"
        >
          Get Directions
        </a>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Suspense
            fallback={<Skeleton className="h-[480px] w-full rounded-2xl" />}
          >
            <SeatMapCanvas
              seats={seats}
              statuses={state.statuses}
              myHeldSeatIds={state.myHeldSeatIds}
              onSeatClick={(seat) => void handleSeatClick(seat)}
            />
          </Suspense>

          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-surface-elevated px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-seat-available" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-seat-held" />
              Held
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-seat-sold" />
              Sold
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-seat-disabled" />
              Disabled
            </span>
          </div>

          {env.VITE_GOOGLE_MAPS_KEY ? (
            <iframe
              title="Venue location map"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src={`https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(env.VITE_GOOGLE_MAPS_KEY)}&q=${mapsQuery}`}
              className="h-56 w-full rounded-2xl border border-border"
            />
          ) : (
            <div className="rounded-2xl border border-border bg-surface-elevated p-4 text-xs text-content-muted">
              Map preview unavailable without <code>VITE_GOOGLE_MAPS_KEY</code>.
              Use the &ldquo;Get Directions&rdquo; link above.
            </div>
          )}
        </div>

        <aside className="space-y-4 rounded-2xl border border-border bg-surface-elevated p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-content">
              Selected Seats ({state.myHeldSeatIds.length})
            </h2>
            {state.expiresAt && !countdown.expired && (
              <Badge variant="warning">Hold {countdown.label}</Badge>
            )}
          </div>

          {state.myHeldSeatIds.length === 0 ? (
            <p className="text-sm text-content-muted">
              Click any green seat on the map to place a 10-minute hold.
            </p>
          ) : (
            <>
              <ul className="space-y-2 text-sm">
                {state.myHeldSeatIds.map((seatId) => (
                  <li
                    key={seatId}
                    className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2"
                  >
                    <span className="font-mono text-xs">{seatId}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-content-muted">
                        {formatMoney(unitPriceMinor)}
                      </span>
                      <button
                        type="button"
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
                        className="text-xs text-red-500 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between border-t border-border pt-3 text-sm font-semibold">
                <span>Total</span>
                <span>
                  {formatMoney(state.myHeldSeatIds.length * unitPriceMinor)}
                </span>
              </div>

              <Button className="w-full" onClick={handleContinueCheckout}>
                Continue to Checkout
              </Button>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

export default EventDetailPage;
