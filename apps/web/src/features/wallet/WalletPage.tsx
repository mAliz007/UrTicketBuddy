import React, { useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ResaleListingStatus,
  TicketListResponseSchema,
  TicketStatus,
  UserRole,
  type TicketResponse,
} from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { formatLocalDateTime, formatMoney } from "@/lib/format";
import { queryKeys } from "@/lib/query";
import {
  Badge,
  Button,
  EventPoster,
  Skeleton,
  buttonClasses,
} from "@/components/ui";
import { ListResaleModal } from "@/features/resale/ListResaleModal";
import { DynamicQrCard } from "./DynamicQrCard";

interface ActiveResaleListingSummary {
  id: string;
  ticketId: string;
  askingPriceMinor: number;
  status: ResaleListingStatus | string;
}

export interface WalletPageProps {
  onOpenResale?: (ticket: TicketResponse) => void;
}

export function WalletPage({ onOpenResale }: WalletPageProps) {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);
  const [resaleTicket, setResaleTicket] = useState<TicketResponse | null>(null);
  const [rotateStatus, setRotateStatus] = useState<string | null>(null);
  const [justListedIds, setJustListedIds] = useState<Set<string>>(
    () => new Set(),
  );

  const rotateKeyMutation = useMutation({
    mutationFn: (ticketId: string) =>
      api.patch(API_ENDPOINTS.tickets.rotateKey(ticketId)),
    onSuccess: () => {
      setRotateStatus("Ticket QR cryptographic seed rotated.");
      void qc.invalidateQueries({ queryKey: queryKeys.tickets.all });
    },
  });

  const { data, isLoading, isError, refetch } = useQuery<TicketResponse[]>({
    queryKey: queryKeys.tickets.myList(),
    queryFn: async () => {
      const raw = await api.get<unknown>(API_ENDPOINTS.tickets.myTickets);
      const list = Array.isArray(raw)
        ? raw
        : ((raw as { items?: unknown[] })?.items ?? []);
      return TicketListResponseSchema.parse(list);
    },
  });

  const { data: activeResaleListings } = useQuery<ActiveResaleListingSummary[]>(
    {
      queryKey: queryKeys.resale.listings(),
      queryFn: async () => {
        const raw = await api.get<
          | ActiveResaleListingSummary[]
          | { items?: ActiveResaleListingSummary[] }
        >(`${API_ENDPOINTS.resale.listings}?pageSize=100`);
        return Array.isArray(raw) ? raw : (raw?.items ?? []);
      },
      retry: false,
    },
  );

  const activeListingByTicketId = useMemo(() => {
    const map = new Map<string, ActiveResaleListingSummary>();
    for (const listing of activeResaleListings ?? []) {
      if (!listing.status || listing.status === ResaleListingStatus.ACTIVE) {
        map.set(listing.ticketId, listing);
      }
    }
    return map;
  }, [activeResaleListings]);

  const tickets = data ?? [];

  if (user?.role === UserRole.ORGANIZER) {
    return <Navigate to="/organizer" replace />;
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-strong pb-6">
        <div className="space-y-2">
          <p className="eyebrow">Admission Passes</p>
          <h1 className="display-xl text-4xl text-content sm:text-5xl">
            Ticket Wallet
          </h1>
          <p className="text-sm text-content-muted">
            Dynamic HMAC-SHA256 QR codes rotate every 30 seconds for turnstile
            security.
          </p>
        </div>
        <Link to="/resale" className={buttonClasses("secondary", "sm")}>
          Resale Market
        </Link>
      </header>

      {rotateStatus && (
        <div
          role="status"
          className="rounded-md border border-l-4 border-border border-l-emerald-500 bg-surface-elevated px-4 py-3 text-xs font-medium text-emerald-600 dark:text-emerald-400"
        >
          {rotateStatus}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2">
          <Skeleton className="h-72 w-full rounded-md" />
          <Skeleton className="h-72 w-full rounded-md" />
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="rounded-md border border-l-4 border-border border-l-red-500 bg-surface-elevated p-6 text-sm text-red-600 dark:text-red-400"
        >
          <p className="font-medium">Failed to load your tickets.</p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3"
            onClick={() => void refetch()}
          >
            Retry
          </Button>
        </div>
      ) : tickets.length === 0 ? (
        <div className="flex flex-col items-center rounded-md border border-dashed border-border bg-surface-elevated p-12 text-center">
          <div
            aria-hidden="true"
            className="ticket-notch-y mb-4 grid h-14 w-20 place-items-center rounded-sm border-2 border-dashed border-border font-mono text-xs text-content-muted"
            style={{ "--notch": "6px" } as React.CSSProperties}
          >
            — —
          </div>
          <p className="text-base font-bold text-content">
            No tickets in your wallet
          </p>
          <p className="mt-1 text-sm text-content-muted">
            Purchased tickets will appear here with their live rotating QR
            passes.
          </p>
          <Link to="/events" className={buttonClasses("primary", "sm", "mt-5")}>
            Browse Events
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {tickets.map((ticket) => {
            const isIssued = ticket.status === TicketStatus.ISSUED;
            const isExpanded = expandedTicketId === ticket.id;
            const activeListing = activeListingByTicketId.get(ticket.id);
            const isListedForResale =
              Boolean(activeListing) || justListedIds.has(ticket.id);
            return (
              <article key={ticket.id} className="ticket-lift">
                <div
                  className="ticket-notch-y overflow-hidden rounded-md border border-border bg-surface-elevated"
                  style={{ "--notch-y": "144px" } as React.CSSProperties}
                >
                  <EventPoster
                    title={ticket.eventName ?? `PASS ${ticket.id.slice(0, 4)}`}
                    category={ticket.venueName ?? "Admit One"}
                    subtitle={
                      ticket.eventStartTime
                        ? formatLocalDateTime(ticket.eventStartTime)
                        : undefined
                    }
                    badgeText={
                      isListedForResale
                        ? "Listed"
                        : isIssued
                          ? "Valid"
                          : ticket.status
                    }
                    seed={ticket.id}
                    sheen={isIssued}
                    className="h-36"
                  />

                  <div className="space-y-4 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="label-mono">Ticket Reference</p>
                        <p className="mt-0.5 truncate font-display text-sm font-extrabold text-content">
                          {ticket.eventName ??
                            `#${ticket.id.slice(0, 8).toUpperCase()}`}
                        </p>
                        {ticket.venueName && (
                          <p className="mt-0.5 truncate text-xs text-content-muted">
                            {ticket.venueName}
                            {ticket.eventStartTime
                              ? ` · ${formatLocalDateTime(ticket.eventStartTime)}`
                              : ""}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {isListedForResale && (
                          <Badge variant="warning">Listed for Resale</Badge>
                        )}
                        <Badge
                          variant={
                            isIssued
                              ? "success"
                              : ticket.status === TicketStatus.CHECKED_IN
                                ? "neutral"
                                : "danger"
                          }
                        >
                          {ticket.status}
                        </Badge>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 border-t border-border pt-3">
                      <div>
                        <p className="label-mono">Face Value</p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-content tabular">
                          {formatMoney(
                            ticket.faceValueMinor,
                            ticket.currency ?? "PKR",
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="label-mono">Seat / Entry</p>
                        <p className="mt-0.5 truncate font-mono text-sm font-bold text-content">
                          {ticket.seatLabel || ticket.eventSeatId || "GENERAL"}
                        </p>
                      </div>
                    </div>

                    {isExpanded && isIssued && (
                      <DynamicQrCard ticketId={ticket.id} />
                    )}

                    <div className="perforation-x" />

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {isIssued && (
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() =>
                            setExpandedTicketId(isExpanded ? null : ticket.id)
                          }
                        >
                          {isExpanded ? "Hide QR Pass" : "Show Dynamic QR"}
                        </Button>
                      )}
                      {isIssued && isListedForResale && (
                        <Link
                          to="/resale"
                          className={buttonClasses(
                            "secondary",
                            "sm",
                            "flex-1 text-center",
                          )}
                        >
                          {activeListing
                            ? `Listed (${formatMoney(activeListing.askingPriceMinor)})`
                            : "View Resale Listing"}
                        </Link>
                      )}
                      {isIssued && !isListedForResale && (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="flex-1"
                          title="List this ticket on the capped resale marketplace"
                          onClick={() =>
                            onOpenResale
                              ? onOpenResale(ticket)
                              : setResaleTicket(ticket)
                          }
                        >
                          List for Resale
                        </Button>
                      )}
                      {isIssued && user?.role === UserRole.ADMIN && (
                        <Button
                          size="sm"
                          variant="ghost"
                          loading={
                            rotateKeyMutation.isPending &&
                            rotateKeyMutation.variables === ticket.id
                          }
                          onClick={() => rotateKeyMutation.mutate(ticket.id)}
                        >
                          Rotate QR Key
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ListResaleModal
        ticket={resaleTicket}
        onListed={() => {
          if (resaleTicket) {
            const listedId = resaleTicket.id;
            setJustListedIds((prev) => new Set(prev).add(listedId));
          }
        }}
        onClose={() => setResaleTicket(null)}
      />
    </div>
  );
}

export default WalletPage;
