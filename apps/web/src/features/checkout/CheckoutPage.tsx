import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import {
  CheckoutRequestSchema,
  ErrorCode,
  type OrderResponse,
} from "@urticketbuddy/contracts";
import { ApiError, api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { formatMoney } from "@/lib/format";
import {
  Badge,
  Button,
  Select,
  buttonClasses,
  useToast,
} from "@/components/ui";
import {
  formatHoldCountdown,
  useSeatHoldCartStore,
} from "@/features/seat-map/seatMapReducer";

const PAYMENT_PROVIDERS = [
  { value: "tok_visa", label: "FakeProvider (Test Visa - Instant)" },
  { value: "pm_card_visa", label: "Stripe Test Mode (4242)" },
  { value: "sp_test_token", label: "Safepay Sandbox" },
];

function createIdempotencyKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function CheckoutPage() {
  const { eventId = "" } = useParams();
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const cart = useSeatHoldCartStore();

  const [paymentMethodToken, setPaymentMethodToken] = useState("tok_visa");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [completedOrder, setCompletedOrder] = useState<OrderResponse | null>(
    null,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // One idempotency key per checkout attempt, reused across network retries.
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  const activeSeatIds = cart.eventId === eventId ? cart.seatIds : [];
  const expiresAt = cart.eventId === eventId ? cart.expiresAt : null;
  const countdown = formatHoldCountdown(expiresAt, nowMs);
  const holdProgressPct = expiresAt
    ? Math.max(0, Math.min(100, ((expiresAt - nowMs) / 600_000) * 100))
    : 100;

  useEffect(() => {
    if (!expiresAt || completedOrder) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [expiresAt, completedOrder]);

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const payload = CheckoutRequestSchema.parse({
        eventId,
        seatIds: activeSeatIds,
        paymentMethodToken,
      });
      return api.post<OrderResponse>(API_ENDPOINTS.orders.checkout, payload, {
        idempotencyKey: idempotencyKeyRef.current,
      });
    },
    onSuccess: (order) => {
      setErrorMsg(null);
      setCompletedOrder(order);
      cart.clearCart();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === ErrorCode.HOLD_EXPIRED) {
        pushToast({
          title: "Seat hold expired",
          description: "Your 10-minute hold expired. Please re-select seats.",
          variant: "error",
        });
        cart.clearCart();
        navigate(`/events/${eventId}`);
        return;
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Payment failed. Your seat hold is still active — try again before the timer expires.",
      );
    },
  });

  const handleRemoveSeat = async (seatId: string) => {
    const remaining = activeSeatIds.filter((id) => id !== seatId);
    cart.setCart({
      eventId,
      eventTitle: cart.eventTitle,
      seatIds: remaining,
      unitPriceMinor: cart.unitPriceMinor,
      expiresAt,
    });
    try {
      await api.delete(API_ENDPOINTS.events.seatHold(eventId), {
        body: { seatIds: [seatId] },
      });
    } catch {
      // Ignore release errors on expired hold
    }
  };

  if (completedOrder) {
    return (
      <div className="ticket-lift mx-auto my-8 max-w-xl">
        <section
          className="ticket-notch-y overflow-hidden rounded-md border-2 border-border-strong bg-surface-elevated"
          style={{ "--notch-y": "64%" } as React.CSSProperties}
        >
          <div className="bg-ink px-6 py-5 text-paper">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs uppercase tracking-label text-paper-dim">
                Box Office Receipt
              </span>
              <Badge variant="success">Order Confirmed</Badge>
            </div>
            <h1 className="heading-xl mt-2 text-2xl text-paper sm:text-3xl">
              Tickets Issued Successfully
            </h1>
          </div>

          <div className="space-y-2 px-6 py-5">
            <p className="label-mono">Order Reference</p>
            <p className="font-mono text-sm font-bold text-content">
              {completedOrder.id}
            </p>
            <p className="font-mono text-sm text-content-muted tabular">
              Paid{" "}
              {formatMoney(completedOrder.totalAmount, completedOrder.currency)}
            </p>
          </div>

          <div className="perforation-x mx-6" />

          <div className="flex flex-wrap gap-3 px-6 py-5">
            <Link
              to="/wallet"
              className={buttonClasses("primary", "md", "flex-1")}
            >
              Open Ticket Wallet
            </Link>
            <Link
              to="/account"
              className={buttonClasses("secondary", "md", "flex-1")}
            >
              Order History
            </Link>
          </div>
        </section>
      </div>
    );
  }

  if (activeSeatIds.length === 0) {
    return (
      <div className="ticket-lift mx-auto my-8 max-w-md">
        <section className="rounded-md border border-border-strong bg-surface-elevated p-8 text-center">
          <p className="label-mono">Empty Hold</p>
          <h1 className="heading-xl mt-2 text-2xl text-content">
            No Held Seats
          </h1>
          <p className="mt-2 text-sm text-content-muted">
            Select seats on the event map before checking out.
          </p>
          <Link
            to={`/events/${eventId}`}
            className={buttonClasses("primary", "md", "mt-6")}
          >
            Return to Seat Map
          </Link>
        </section>
      </div>
    );
  }

  const checkoutCurrency = cart.currency || "PKR";
  const getSeatPrice = (seatId: string) =>
    cart.seatPricesMinor?.[seatId] ?? cart.unitPriceMinor;
  const totalMinor = activeSeatIds.reduce(
    (sum, seatId) => sum + getSeatPrice(seatId),
    0,
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-strong pb-5">
        <div>
          <p className="eyebrow">Step 2 of 3 · Payment</p>
          <h1 className="display-xl mt-2 text-3xl text-content sm:text-4xl">
            Checkout
          </h1>
          <p className="mt-1 text-sm text-content-muted">
            {cart.eventTitle || `Event ${eventId}`}
          </p>
        </div>

        <ol
          aria-label="Checkout steps"
          className="hidden items-center gap-2 font-mono text-xs sm:flex"
        >
          <li className="flex items-center gap-2 text-content-muted">
            <span className="grid h-6 w-6 place-items-center rounded-sm border border-border">
              1
            </span>
            Seats
          </li>
          <li className="text-content-muted">——</li>
          <li className="flex items-center gap-2 font-bold text-content">
            <span className="grid h-6 w-6 place-items-center rounded-sm bg-content text-surface">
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
      </header>

      {countdown.expired ? (
        <div
          role="alert"
          className="rounded-md border border-l-4 border-border border-l-red-500 bg-red-500/10 p-4 text-sm font-medium text-red-600 dark:text-red-400"
        >
          Your hold has expired.{" "}
          <Link to={`/events/${eventId}`} className="underline">
            Return to seat map
          </Link>{" "}
          to select seats again.
        </div>
      ) : (
        <div className="rounded-md border border-ink-line bg-ink px-5 py-3.5 text-paper">
          <div className="flex items-center justify-between font-mono text-xs">
            <span>Seats held exclusively for your order</span>
            <strong className="tabular text-brand-400">
              {countdown.label} remaining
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

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Payment Column */}
        <section className="space-y-5 rounded-md border border-border bg-surface-elevated p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-content">
              Payment
            </h2>
            <Badge variant="neutral">Idempotent</Badge>
          </div>

          <Select
            label="Payment Provider"
            value={paymentMethodToken}
            onChange={(e) => {
              setPaymentMethodToken(e.target.value);
              idempotencyKeyRef.current = createIdempotencyKey();
            }}
            options={PAYMENT_PROVIDERS}
          />

          <div className="flex items-start gap-2.5 rounded border border-border bg-surface p-3 text-xs text-content-muted">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>
              Protected by retry-safe <code>Idempotency-Key</code>. Network
              retries never double-charge your card.
            </span>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded border border-l-4 border-border border-l-red-500 bg-red-500/10 p-3 text-xs font-medium text-red-600 dark:text-red-400"
            >
              {errorMsg}
            </div>
          )}

          <Button
            size="lg"
            className="w-full"
            disabled={countdown.expired}
            loading={checkoutMutation.isPending}
            onClick={() => checkoutMutation.mutate()}
          >
            Pay {formatMoney(totalMinor, checkoutCurrency)}
          </Button>
        </section>

        {/* Notched Order Stub */}
        <aside className="ticket-lift self-start">
          <section
            className="ticket-notch-y overflow-hidden rounded-md border border-border bg-surface-elevated"
            style={{ "--notch-y": "calc(100% - 92px)" } as React.CSSProperties}
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="font-display text-base font-extrabold text-content">
                Cart Review
              </h2>
              <span className="font-mono text-xs text-content-muted tabular">
                {activeSeatIds.length}{" "}
                {activeSeatIds.length === 1 ? "seat" : "seats"}
              </span>
            </div>

            <ul className="divide-y divide-border px-5">
              {activeSeatIds.map((seatId) => (
                <li
                  key={seatId}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-content">
                      {seatId}
                    </p>
                    <p className="font-mono text-xs text-content-muted tabular">
                      {formatMoney(getSeatPrice(seatId), checkoutCurrency)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRemoveSeat(seatId)}
                    className="focus-ring rounded-sm px-2 py-1 font-mono text-xs text-red-600 hover:bg-red-500/10 dark:text-red-400"
                  >
                    Release
                  </button>
                </li>
              ))}
            </ul>

            <div className="perforation-x mx-5 my-2" />

            <div className="flex items-baseline justify-between px-5 pb-5 pt-3">
              <span className="text-sm font-semibold text-content">Total</span>
              <span className="display-xl tabular text-2xl text-content">
                {formatMoney(totalMinor, checkoutCurrency)}
              </span>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default CheckoutPage;
