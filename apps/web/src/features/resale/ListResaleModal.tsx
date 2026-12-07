import React, { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CreateResaleListingSchema,
  maxResalePrice,
  type TicketResponse,
} from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { formatMoney } from "@/lib/format";
import { queryKeys } from "@/lib/query";
import { Badge, Button, Input, Modal } from "@/components/ui";

export interface ListResaleModalProps {
  ticket: TicketResponse | null;
  onClose: () => void;
  onListed?: () => void;
}

export function ListResaleModal({
  ticket,
  onClose,
  onListed,
}: ListResaleModalProps) {
  const qc = useQueryClient();
  const capMinor = ticket ? maxResalePrice(ticket.faceValueMinor) : 0;
  const [priceInput, setPriceInput] = useState(String(capMinor));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (ticket) {
      setPriceInput(String(maxResalePrice(ticket.faceValueMinor)));
      setErrorMsg(null);
    }
  }, [ticket]);

  const askingMinor = Number(priceInput);
  const exceedsCap =
    ticket !== null && Number.isFinite(askingMinor) && askingMinor > capMinor;

  const pinPct =
    ticket && capMinor > 0 && Number.isFinite(askingMinor)
      ? Math.max(0, Math.min(100, (askingMinor / capMinor) * 100))
      : 100;

  const listMutation = useMutation({
    mutationFn: async () => {
      if (!ticket) return;
      if (askingMinor > capMinor) {
        throw new Error(
          `Asking price exceeds the 110% cap (${formatMoney(capMinor)}).`,
        );
      }
      const payload = CreateResaleListingSchema.parse({
        ticketId: ticket.id,
        askingPriceMinor: askingMinor,
      });
      return api.post(API_ENDPOINTS.resale.listings, payload);
    },
    onSuccess: () => {
      setErrorMsg(null);
      void qc.invalidateQueries({ queryKey: queryKeys.resale.all });
      onListed?.();
      onClose();
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : "Failed to list ticket");
    },
  });

  return (
    <Modal
      open={Boolean(ticket)}
      onClose={onClose}
      title="List Ticket for Capped Resale"
    >
      {ticket && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            listMutation.mutate();
          }}
          className="space-y-5"
        >
          {/* Visual 110% Price Cap Meter */}
          <div className="space-y-2.5 rounded border border-border bg-surface p-4">
            <div className="flex items-center justify-between">
              <span className="label-mono">110% Hard Price Ceiling</span>
              <Badge variant={exceedsCap ? "danger" : "success"}>
                {exceedsCap ? "Over 110% Cap" : "Under Cap"}
              </Badge>
            </div>

            <div className="relative pt-1">
              <div className="flex h-3 overflow-hidden rounded-sm">
                <div className="h-full w-[90.9%] bg-content/20" />
                <div
                  className="h-full flex-1"
                  style={{
                    background:
                      "repeating-linear-gradient(135deg, #FF4F14 0 5px, #C93508 5px 10px)",
                  }}
                />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 h-5 w-[3px] -translate-x-1/2 rounded-sm bg-content"
                style={{ left: `${pinPct}%` }}
              />
            </div>

            <div className="flex justify-between font-mono text-[11px] text-content-muted tabular">
              <span>Face: {formatMoney(ticket.faceValueMinor)}</span>
              <span className="font-bold text-accent">
                Max (110%): {formatMoney(capMinor)} ({capMinor})
              </span>
            </div>
          </div>

          <Input
            label="Asking Price (minor units)"
            type="number"
            min={1}
            unit="minor"
            value={priceInput}
            onChange={(e) => {
              setPriceInput(e.target.value);
              setErrorMsg(null);
            }}
          />

          {(exceedsCap || errorMsg) && (
            <p
              role="alert"
              className="rounded border border-l-4 border-border border-l-red-500 bg-red-500/10 p-3 text-xs font-medium text-red-600 dark:text-red-400"
            >
              {errorMsg ??
                `Price cannot exceed the 110% cap of ${capMinor} minor units (${formatMoney(capMinor)}).`}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={
                exceedsCap || !Number.isInteger(askingMinor) || askingMinor <= 0
              }
              loading={listMutation.isPending}
            >
              Publish Listing
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
