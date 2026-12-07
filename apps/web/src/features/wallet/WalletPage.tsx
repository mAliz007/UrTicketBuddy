import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  TicketListResponseSchema,
  TicketStatus,
  type TicketResponse,
} from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { formatMoney } from "@/lib/format";
import { queryKeys } from "@/lib/query";
import { Badge, Button, Skeleton } from "@/components/ui";
import { ListResaleModal } from "@/features/resale/ListResaleModal";
import { DynamicQrCard } from "./DynamicQrCard";

export interface WalletPageProps {
  onOpenResale?: (ticket: TicketResponse) => void;
}

export function WalletPage({ onOpenResale }: WalletPageProps) {
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);
  const [resaleTicket, setResaleTicket] = useState<TicketResponse | null>(null);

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

  const tickets = data ?? [];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-content">Ticket Wallet</h1>
        <p className="text-sm text-content-muted">
          Dynamic HMAC-SHA256 QR codes rotate every 30 seconds for turnstile
          security.
        </p>
      </header>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-44 w-full rounded-2xl" />
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/40 bg-surface-elevated p-6 text-center text-sm text-red-500"
        >
          <p>Failed to load your tickets.</p>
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
        <div className="rounded-2xl border border-border bg-surface-elevated p-10 text-center">
          <p className="font-semibold text-content">
            No tickets in your wallet
          </p>
          <p className="mt-1 text-sm text-content-muted">
            Purchased tickets will appear here with their live rotating QR
            passes.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {tickets.map((ticket) => {
            const isIssued = ticket.status === TicketStatus.ISSUED;
            const isExpanded = expandedTicketId === ticket.id;
            return (
              <article
                key={ticket.id}
                className="space-y-4 rounded-2xl border border-border bg-surface-elevated p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-content-muted">
                      Ticket {ticket.id.slice(0, 8)}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-content">
                      Face Value: {formatMoney(ticket.faceValueMinor)}
                    </p>
                  </div>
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

                {isExpanded && isIssued && (
                  <DynamicQrCard ticketId={ticket.id} />
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {isIssued && (
                    <Button
                      size="sm"
                      onClick={() =>
                        setExpandedTicketId(isExpanded ? null : ticket.id)
                      }
                    >
                      {isExpanded ? "Hide QR Pass" : "Show Dynamic QR"}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!isIssued}
                    title={
                      isIssued
                        ? "List this ticket on the capped resale marketplace"
                        : "Checked-in, void, or revoked tickets cannot be resold"
                    }
                    onClick={() =>
                      onOpenResale
                        ? onOpenResale(ticket)
                        : setResaleTicket(ticket)
                    }
                  >
                    List for Resale
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ListResaleModal
        ticket={resaleTicket}
        onClose={() => setResaleTicket(null)}
      />
    </div>
  );
}

export default WalletPage;
