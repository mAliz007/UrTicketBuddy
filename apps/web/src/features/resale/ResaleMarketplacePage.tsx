import React, { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { Badge, Button, Input, Select, Skeleton } from "@/components/ui";

const PAYMENT_OPTIONS = [
  { value: "tok_visa", label: "Sandbox Test Visa (Instant)" },
  { value: "pm_card_visa", label: "Stripe Test Mode (4242)" },
  { value: "sp_test_token", label: "Safepay Sandbox" },
];

export interface ResaleListingItem {
  id: string;
  ticketId: string;
  eventId: string;
  sellerId: string;
  askingPriceMinor: number;
  faceValueMinor?: number;
  ticket?: {
    faceValueMinor?: number;
  };
  status: ResaleListingStatus;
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

export function ResaleMarketplacePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [eventFilter, setEventFilter] = useState("");
  const [paymentMethodToken, setPaymentMethodToken] = useState("tok_visa");
  const [banner, setBanner] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);
  // One Idempotency-Key per listing purchase attempt, reused across network retries.
  const idempotencyKeysRef = useRef<Map<string, string>>(new Map());
  const { data: publicEvents } = usePublicEvents({ page: 1, pageSize: 50 });
  const eventOptions = [
    { value: "", label: "All Events" },
    ...(publicEvents?.items ?? []).map((ev) => ({
      value: ev.id,
      label: ev.title,
    })),
  ];

  const getOrCreateIdempotencyKey = (listingId: string): string => {
    const existing = idempotencyKeysRef.current.get(listingId);
    if (existing) {
      return existing;
    }
    const next = createIdempotencyKey();
    idempotencyKeysRef.current.set(listingId, next);
    return next;
  };

  const { data, isLoading } = useQuery<ResaleListingItem[]>({
    queryKey: queryKeys.resale.listings(eventFilter || undefined),
    queryFn: async () => {
      const qs = eventFilter.trim()
        ? `?eventId=${encodeURIComponent(eventFilter.trim())}`
        : "";
      const raw = await api.get<
        ResaleListingItem[] | { items: ResaleListingItem[] }
      >(`${API_ENDPOINTS.resale.listings}${qs}`);
      return Array.isArray(raw) ? raw : (raw.items ?? []);
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: (listingId: string) =>
      api.patch(API_ENDPOINTS.resale.listing(listingId), {
        status: ResaleListingStatus.WITHDRAWN,
      }),
    onSuccess: () => {
      setBanner({ tone: "ok", text: "Resale listing withdrawn." });
      void qc.invalidateQueries({ queryKey: queryKeys.resale.all });
      void qc.invalidateQueries({ queryKey: queryKeys.tickets.all });
    },
  });

  const purchaseMutation = useMutation({
    mutationFn: (listingId: string) => {
      const payload = PurchaseResaleListingSchema.parse({
        paymentMethodToken,
      });
      const idempotencyKey = getOrCreateIdempotencyKey(listingId);
      return api.post(API_ENDPOINTS.resale.purchase(listingId), payload, {
        idempotencyKey,
      });
    },
    onSuccess: (_res, listingId) => {
      idempotencyKeysRef.current.delete(listingId);
      setBanner({
        tone: "ok",
        text: "Resale ticket purchased! Old QR invalidated and transferred to your wallet.",
      });
      void qc.invalidateQueries({ queryKey: queryKeys.resale.all });
      void qc.invalidateQueries({ queryKey: queryKeys.tickets.all });
    },
    onError: (err, listingId) => {
      if (err instanceof ApiError && err.status === 409) {
        idempotencyKeysRef.current.delete(listingId);
        setBanner({
          tone: "error",
          text: "Listing no longer available — another buyer completed this purchase first.",
        });
      } else {
        if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
          idempotencyKeysRef.current.delete(listingId);
        }
        setBanner({
          tone: "error",
          text: err instanceof Error ? err.message : "Resale purchase failed",
        });
      }
    },
  });

  const listings = data ?? [];

  return (
    <div className="space-y-8">
      <header className="space-y-2 border-b border-border-strong pb-6">
        <p className="eyebrow">Fan-to-Fan Exchange · Max 110%</p>
        <h1 className="display-xl text-4xl text-content sm:text-5xl">
          Capped P2P Resale Marketplace
        </h1>
        <p className="max-w-2xl text-sm text-content-muted">
          Verified face-value-capped resale (max 110%). Every transfer rotates
          the ticket&apos;s cryptographic seed so seller screenshots immediately
          expire.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {eventOptions.length > 1 && (
          <Select
            label="Quick-Filter Event"
            value={
              eventOptions.some((opt) => opt.value === eventFilter)
                ? eventFilter
                : ""
            }
            onChange={(e) => setEventFilter(e.target.value)}
            options={eventOptions}
          />
        )}
        <Input
          label="Filter by Event ID"
          placeholder="Optional event UUID"
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
        />
        <Select
          label="Payment Method"
          value={paymentMethodToken}
          onChange={(e) => setPaymentMethodToken(e.target.value)}
          options={PAYMENT_OPTIONS}
        />
      </div>

      {banner && (
        <div
          role={banner.tone === "error" ? "alert" : "status"}
          className={`rounded-md border border-l-4 border-border bg-surface-elevated px-4 py-3 text-sm font-medium ${
            banner.tone === "error"
              ? "border-l-red-500 text-red-600 dark:text-red-400"
              : "border-l-emerald-500 text-emerald-600 dark:text-emerald-400"
          }`}
        >
          {banner.text}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-52 w-full rounded-md" />
          <Skeleton className="h-52 w-full rounded-md" />
          <Skeleton className="h-52 w-full rounded-md" />
        </div>
      ) : listings.length === 0 ? (
        <div className="flex flex-col items-center rounded-md border border-dashed border-border bg-surface-elevated p-12 text-center">
          <div
            aria-hidden="true"
            className="ticket-notch-y mb-4 grid h-14 w-20 place-items-center rounded-sm border-2 border-dashed border-border font-mono text-xs text-content-muted"
            style={{ "--notch": "6px" } as React.CSSProperties}
          >
            — —
          </div>
          <p className="text-base font-bold text-content">
            No active resale listings found.
          </p>
          <p className="mt-1 text-sm text-content-muted">
            Fan listings appear here at or below 110% of original face value.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => {
            const isSeller = user?.id === item.sellerId;
            const faceMinor =
              item.faceValueMinor ?? item.ticket?.faceValueMinor ?? 0;
            const ratioPct =
              faceMinor > 0
                ? Math.round((item.askingPriceMinor / faceMinor) * 100)
                : null;
            return (
              <article key={item.id} className="ticket-lift">
                <div
                  className="ticket-notch-y flex h-full flex-col justify-between rounded-md border border-border bg-surface-elevated"
                  style={
                    { "--notch-y": "calc(100% - 68px)" } as React.CSSProperties
                  }
                >
                  <div className="space-y-3 p-5 pb-4">
                    <div className="flex items-center justify-between">
                      <Badge variant="success">{item.status}</Badge>
                      <span className="font-mono text-xs text-content-muted">
                        #{item.id.slice(0, 8).toUpperCase()}
                      </span>
                    </div>

                    <div>
                      <p className="label-mono">Asking Price</p>
                      <p className="display-xl tabular mt-1 text-3xl text-content">
                        {formatMoney(item.askingPriceMinor)}
                      </p>
                    </div>

                    {faceMinor > 0 && ratioPct !== null && (
                      <div className="flex items-center justify-between font-mono text-xs text-content-muted tabular">
                        <span>Face: {formatMoney(faceMinor)}</span>
                        <Badge variant="neutral">{ratioPct}% of face</Badge>
                      </div>
                    )}
                  </div>

                  <div className="perforation-x mx-5" />

                  <div className="p-5 pt-4">
                    {isSeller ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="w-full"
                        loading={
                          withdrawMutation.isPending &&
                          withdrawMutation.variables === item.id
                        }
                        onClick={() => withdrawMutation.mutate(item.id)}
                      >
                        Withdraw Listing
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        className="w-full"
                        loading={
                          purchaseMutation.isPending &&
                          purchaseMutation.variables === item.id
                        }
                        onClick={() => {
                          if (!user) {
                            setBanner({
                              tone: "error",
                              text: "Please sign in with a customer account to purchase a resale ticket.",
                            });
                            return;
                          }
                          purchaseMutation.mutate(item.id);
                        }}
                      >
                        Buy Resale Ticket
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ResaleMarketplacePage;
