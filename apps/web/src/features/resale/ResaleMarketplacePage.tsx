import React, { useState } from "react";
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
import { Badge, Button, Input, Skeleton } from "@/components/ui";

export interface ResaleListingItem {
  id: string;
  ticketId: string;
  eventId: string;
  sellerId: string;
  askingPriceMinor: number;
  faceValueMinor: number;
  status: ResaleListingStatus;
}

export function ResaleMarketplacePage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [eventFilter, setEventFilter] = useState("");
  const [banner, setBanner] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);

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
    },
  });

  const purchaseMutation = useMutation({
    mutationFn: (listingId: string) => {
      const payload = PurchaseResaleListingSchema.parse({
        paymentMethodToken: "tok_visa",
      });
      return api.post(API_ENDPOINTS.resale.purchase(listingId), payload);
    },
    onSuccess: () => {
      setBanner({
        tone: "ok",
        text: "Resale ticket purchased! Old QR invalidated and transferred to your wallet.",
      });
      void qc.invalidateQueries({ queryKey: queryKeys.resale.all });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        setBanner({
          tone: "error",
          text: "Listing no longer available — another buyer completed this purchase first.",
        });
      } else {
        setBanner({
          tone: "error",
          text: err instanceof Error ? err.message : "Resale purchase failed",
        });
      }
    },
  });

  const listings = data ?? [];

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-content">
          Capped P2P Resale Marketplace
        </h1>
        <p className="text-sm text-content-muted">
          Verified face-value-capped resale (max 110%). Every transfer rotates
          the ticket&apos;s cryptographic seed.
        </p>
      </header>

      <div className="max-w-sm">
        <Input
          label="Filter by Event ID"
          placeholder="Optional event UUID"
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
        />
      </div>

      {banner && (
        <div
          role={banner.tone === "error" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm ${
            banner.tone === "error"
              ? "border-red-500/40 bg-red-500/10 text-red-500"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
          }`}
        >
          {banner.text}
        </div>
      )}

      {isLoading ? (
        <Skeleton className="h-32 w-full rounded-2xl" />
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface-elevated p-8 text-center text-sm text-content-muted">
          No active resale listings found.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => {
            const isSeller = user?.id === item.sellerId;
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between space-y-4 rounded-2xl border border-border bg-surface-elevated p-5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Badge variant="success">{item.status}</Badge>
                    <span className="font-mono text-xs text-content-muted">
                      #{item.id.slice(0, 8)}
                    </span>
                  </div>
                  <p className="pt-2 text-lg font-bold text-content">
                    {formatMoney(item.askingPriceMinor)}
                  </p>
                  <p className="text-xs text-content-muted">
                    Original face value: {formatMoney(item.faceValueMinor)}
                  </p>
                </div>

                <div className="flex gap-2">
                  {isSeller ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="w-full"
                      loading={withdrawMutation.isPending}
                      onClick={() => withdrawMutation.mutate(item.id)}
                    >
                      Withdraw Listing
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      className="w-full"
                      loading={purchaseMutation.isPending}
                      onClick={() => purchaseMutation.mutate(item.id)}
                    >
                      Buy Resale Ticket
                    </Button>
                  )}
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
