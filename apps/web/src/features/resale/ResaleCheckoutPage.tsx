import React, { useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import {
  PurchaseResaleListingSchema,
  ResaleListingStatus,
} from "@urticketbuddy/contracts";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { formatMoney } from "@/lib/format";
import { queryKeys } from "@/lib/query";
import { usePublicEvents } from "@/features/events/eventsApi";
import {
  Badge,
  Button,
  Select,
  Skeleton,
  buttonClasses,
} from "@/components/ui";
import type { ResaleListingItem } from "./ResaleMarketplacePage";

const PAYMENT_PROVIDERS = [
  { value: "tok_visa", label: "FakeProvider (Test Visa - Instant)" },
  { value: "pm_card_visa", label: "Stripe Test Mode (4242)" },
  { value: "sp_test_token", label: "Safepay Sandbox" },
];

interface ResaleCheckoutLocationState {
  listing?: ResaleListingItem;
  eventTitle?: string;
}

function createIdempotencyKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `idem-resale-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function ResaleCheckoutPage() {
  const { listingId = "" } = useParams();
  const location = useLocation();
  const locationState = (location.state ??
    null) as ResaleCheckoutLocationState | null;
  const { user } = useAuth();
  const qc = useQueryClient();

  const [paymentMethodToken, setPaymentMethodToken] = useState("tok_visa");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completed, setCompleted] = useState<{
    listingId: string;
    paidMinor: number;
    eventTitle: string;
  } | null>(null);

  // One idempotency key per purchase attempt, reused across 5xx/network retries.
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  const { data: fetchedListings, isLoading: listingsLoading } = useQuery<
    ResaleListingItem[]
  >({
    queryKey: queryKeys.resale.listings(undefined),
    queryFn: async () => {
      const raw = await api.get<
        ResaleListingItem[] | { items: ResaleListingItem[] }
      >(API_ENDPOINTS.resale.listings);
      return Array.isArray(raw) ? raw : (raw.items ?? []);
    },
    enabled: !locationState?.listing && Boolean(listingId),
  });

  const { data: publicEvents } = usePublicEvents({ page: 1, pageSize: 50 });

  const listing =
    locationState?.listing ??
    fetchedListings?.find((item) => item.id === listingId) ??
    null;

  const resolvedEventTitle =
    locationState?.eventTitle ||
    publicEvents?.items.find((ev) => ev.id === listing?.eventId)?.title ||
    (listing ? `Event ${listing.eventId.slice(0, 8).toUpperCase()}` : "");

  const purchaseMutation = useMutation({
    mutationFn: async () => {
      if (!listing) {
        throw new Error("Resale listing not found");
      }
      const payload = PurchaseResaleListingSchema.parse({
        paymentMethodToken,
      });
      return api.post(API_ENDPOINTS.resale.purchase(listing.id), payload, {
        idempotencyKey: idempotencyKeyRef.current,
      });
    },
    onSuccess: () => {
      if (!listing) return;
      setErrorMsg(null);
      setCompleted({
        listingId: listing.id,
        paidMinor: listing.askingPriceMinor,
        eventTitle: resolvedEventTitle,
      });
      void qc.invalidateQueries({ queryKey: queryKeys.resale.all });
      void qc.invalidateQueries({ queryKey: queryKeys.tickets.all });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        idempotencyKeyRef.current = createIdempotencyKey();
        setErrorMsg(
          "Listing no longer available — another buyer completed this purchase first.",
        );
        return;
      }
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
        idempotencyKeyRef.current = createIdempotencyKey();
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Resale payment failed. Please try again.",
      );
    },
  });

  if (completed) {
    return (
      <div className="ticket-lift mx-auto my-8 max-w-xl">
        <section
          role="status"
          className="ticket-notch-y overflow-hidden rounded-md border-2 border-border-strong bg-surface-elevated"
          style={{ "--notch-y": "64%" } as React.CSSProperties}
        >
          <div className="bg-ink px-6 py-5 text-paper">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs uppercase tracking-label text-paper-dim">
                Resale Transfer Receipt
              </span>
              <Badge variant="success">Transfer Confirmed</Badge>
            </div>
            <h1 className="heading-xl mt-2 text-2xl text-paper sm:text-3xl">
              Resale Ticket Purchased!
            </h1>
          </div>

          <div className="space-y-2 px-6 py-5">
            <p className="label-mono">Listing Reference</p>
            <p className="font-mono text-sm font-bold text-content">
              #{completed.listingId.slice(0, 8).toUpperCase()}
            </p>
            <p className="text-sm text-content">{completed.eventTitle}</p>
            <p className="font-mono text-sm text-content-muted tabular">
              Paid {formatMoney(completed.paidMinor)}
            </p>
            <p className="pt-1 text-xs text-content-muted">
              The seller&apos;s previous QR code has been cryptographically
              invalidated and a fresh dynamic pass is now active in your wallet.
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
              to="/resale"
              className={buttonClasses("secondary", "md", "flex-1")}
            >
              Back to Resale Market
            </Link>
          </div>
        </section>
      </div>
    );
  }

  if (listingsLoading && !listing) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-14 w-64 rounded-md" />
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <Skeleton className="h-72 rounded-md" />
          <Skeleton className="h-64 rounded-md" />
        </div>
      </div>
    );
  }

  if (!listing || listing.status !== ResaleListingStatus.ACTIVE) {
    return (
      <div className="ticket-lift mx-auto my-8 max-w-md">
        <section className="rounded-md border border-border-strong bg-surface-elevated p-8 text-center">
          <p className="label-mono">Unavailable Listing</p>
          <h1 className="heading-xl mt-2 text-2xl text-content">
            Listing No Longer Active
          </h1>
          <p className="mt-2 text-sm text-content-muted">
            This resale ticket may have already been purchased or withdrawn by
            the seller.
          </p>
          <Link to="/resale" className={buttonClasses("primary", "md", "mt-6")}>
            Return to Resale Marketplace
          </Link>
        </section>
      </div>
    );
  }

  const isOwnListing = user?.id === listing.sellerId;
  const faceMinor =
    listing.faceValueMinor ?? listing.ticket?.faceValueMinor ?? 0;
  const ratioPct =
    faceMinor > 0
      ? Math.round((listing.askingPriceMinor / faceMinor) * 100)
      : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-strong pb-5">
        <div>
          <p className="eyebrow">Step 2 of 3 · Resale Payment</p>
          <h1 className="display-xl mt-2 text-3xl text-content sm:text-4xl">
            Resale Checkout
          </h1>
          <p className="mt-1 text-sm text-content-muted">
            {resolvedEventTitle} · Listing #
            {listing.id.slice(0, 8).toUpperCase()}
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
            Listing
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
            Transfer
          </li>
        </ol>
      </header>

      {isOwnListing && (
        <div
          role="alert"
          className="rounded-md border border-l-4 border-border border-l-amber-500 bg-amber-500/10 p-4 text-sm font-medium text-amber-700 dark:text-amber-400"
        >
          You cannot purchase your own resale listing.{" "}
          <Link to="/resale" className="underline">
            Return to Resale Marketplace
          </Link>{" "}
          to withdraw it instead.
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
              Protected by retry-safe <code>Idempotency-Key</code> and atomic
              ownership transfer. Completing payment immediately rotates the
              ticket&apos;s QR seed so the seller&apos;s previous pass expires.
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

          <div className="flex flex-wrap gap-3">
            <Button
              size="lg"
              className="flex-1"
              disabled={isOwnListing}
              loading={purchaseMutation.isPending}
              onClick={() => purchaseMutation.mutate()}
            >
              Pay {formatMoney(listing.askingPriceMinor)}
            </Button>
            <Link
              to="/resale"
              className={buttonClasses("secondary", "lg", "sm:w-auto")}
            >
              Cancel
            </Link>
          </div>
        </section>

        {/* Notched Order Stub */}
        <aside className="ticket-lift self-start">
          <section
            className="ticket-notch-y overflow-hidden rounded-md border border-border bg-surface-elevated"
            style={{ "--notch-y": "calc(100% - 92px)" } as React.CSSProperties}
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="font-display text-base font-extrabold text-content">
                Resale Summary
              </h2>
              <Badge variant="success">110% Cap Verified</Badge>
            </div>

            <div className="space-y-3 px-5 py-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-content-muted">Event</span>
                <span className="text-right font-semibold text-content">
                  {resolvedEventTitle}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-content-muted">Listing</span>
                <span className="font-mono font-bold text-content">
                  #{listing.id.slice(0, 8).toUpperCase()}
                </span>
              </div>
              {faceMinor > 0 && ratioPct !== null && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-content-muted">Original Face</span>
                  <span className="font-mono text-content tabular">
                    {formatMoney(faceMinor)} ({ratioPct}% cap)
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-content-muted">QR Transfer</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">
                  Instant Seed Rotation
                </span>
              </div>
            </div>

            <div className="perforation-x mx-5 my-2" />

            <div className="flex items-baseline justify-between px-5 pb-5 pt-3">
              <span className="text-sm font-semibold text-content">Total</span>
              <span className="display-xl tabular text-2xl text-content">
                {formatMoney(listing.askingPriceMinor)}
              </span>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default ResaleCheckoutPage;
