import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import {
  CheckoutRequestSchema,
  ErrorCode,
  type OrderResponse,
} from "@urticketbuddy/contracts";
import { ApiError, api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { formatMoney } from "@/lib/format";
import { Badge, Button, Select, useToast } from "@/components/ui";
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
          : "Payment failed. Your holds were released.",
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
      <section className="mx-auto max-w-xl space-y-5 rounded-2xl border border-emerald-500/40 bg-surface-elevated p-8 text-center">
        <Badge variant="success">Order Confirmed</Badge>
        <h1 className="text-2xl font-bold text-content">
          Tickets Issued Successfully
        </h1>
        <p className="text-sm text-content-muted">
          Order <code className="font-mono">{completedOrder.id}</code> &middot;{" "}
          {formatMoney(completedOrder.totalAmount, completedOrder.currency)}
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            to="/wallet"
            className="focus-ring rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Open Ticket Wallet
          </Link>
          <Link
            to="/account"
            className="focus-ring rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-content hover:bg-surface-muted"
          >
            Order History
          </Link>
        </div>
      </section>
    );
  }

  if (activeSeatIds.length === 0) {
    return (
      <section className="mx-auto max-w-xl space-y-4 rounded-2xl border border-border bg-surface-elevated p-8 text-center">
        <h1 className="text-xl font-bold text-content">No Held Seats</h1>
        <p className="text-sm text-content-muted">
          Select seats on the event map before checking out.
        </p>
        <Link
          to={`/events/${eventId}`}
          className="focus-ring inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white"
        >
          Return to Seat Map
        </Link>
      </section>
    );
  }

  const totalMinor = activeSeatIds.length * cart.unitPriceMinor;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-content">Checkout</h1>
          <p className="text-sm text-content-muted">
            {cart.eventTitle || `Event ${eventId}`}
          </p>
        </div>
        <Badge variant={countdown.expired ? "danger" : "warning"}>
          {countdown.expired
            ? "Hold Expired"
            : `Hold expires in ${countdown.label}`}
        </Badge>
      </header>

      {countdown.expired && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-500"
        >
          Your hold has expired.{" "}
          <Link to={`/events/${eventId}`} className="underline">
            Return to seat map
          </Link>{" "}
          to select seats again.
        </div>
      )}

      <section className="space-y-3 rounded-2xl border border-border bg-surface-elevated p-5">
        <h2 className="text-base font-semibold text-content">Cart Review</h2>
        <ul className="space-y-2 text-sm">
          {activeSeatIds.map((seatId) => (
            <li
              key={seatId}
              className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2"
            >
              <span className="font-mono text-xs">{seatId}</span>
              <div className="flex items-center gap-3">
                <span>{formatMoney(cart.unitPriceMinor)}</span>
                <button
                  type="button"
                  onClick={() => void handleRemoveSeat(seatId)}
                  className="text-xs text-red-500 hover:underline"
                >
                  Release
                </button>
              </div>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-border pt-3 text-base font-bold">
          <span>Total</span>
          <span>{formatMoney(totalMinor)}</span>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface-elevated p-5">
        <h2 className="text-base font-semibold text-content">Payment</h2>
        <Select
          label="Payment Provider"
          value={paymentMethodToken}
          onChange={(e) => setPaymentMethodToken(e.target.value)}
          options={PAYMENT_PROVIDERS}
        />

        {errorMsg && (
          <p role="alert" className="text-xs text-red-500">
            {errorMsg}
          </p>
        )}

        <Button
          className="w-full"
          disabled={countdown.expired}
          loading={checkoutMutation.isPending}
          onClick={() => checkoutMutation.mutate()}
        >
          Pay {formatMoney(totalMinor)}
        </Button>
      </section>
    </div>
  );
}

export default CheckoutPage;
