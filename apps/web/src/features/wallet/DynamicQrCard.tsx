import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import {
  DynamicQrResponseSchema,
  type DynamicQrResponse,
} from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { cn } from "@/lib/format";
import { queryKeys } from "@/lib/query";
import { Button, Skeleton } from "@/components/ui";
import { computeQrWindow } from "./qrWindow";

export interface DynamicQrCardProps {
  ticketId: string;
}

const TOTAL_TICKS = 30;

export function DynamicQrCard({ ticketId }: DynamicQrCardProps) {
  const [windowState, setWindowState] = useState(() => computeQrWindow());

  useEffect(() => {
    const id = window.setInterval(() => {
      setWindowState(computeQrWindow());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const { data, isLoading, isError, refetch } = useQuery<DynamicQrResponse>({
    queryKey: [
      ...queryKeys.tickets.dynamicQr(ticketId),
      windowState.windowIndex,
    ],
    queryFn: async () => {
      const raw = await api.get<unknown>(
        API_ENDPOINTS.tickets.dynamicQr(ticketId),
      );
      return DynamicQrResponseSchema.parse(raw);
    },
    staleTime: 0,
    gcTime: 0,
  });

  const urgent = windowState.secondsRemaining <= 5;

  return (
    <div className="flex flex-col items-center gap-3.5 rounded-md border border-border bg-surface p-4">
      {isLoading ? (
        <Skeleton className="h-48 w-48 rounded-sm" label="Loading QR pass" />
      ) : isError || !data ? (
        <div
          role="alert"
          className="space-y-2 py-6 text-center text-xs font-medium text-red-600 dark:text-red-400"
        >
          <p>Could not refresh dynamic QR code.</p>
          <Button size="sm" variant="secondary" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="rounded border border-border bg-white p-3.5 shadow-sm">
          <QRCodeSVG
            value={data.token}
            size={180}
            level="M"
            fgColor="#17150F"
            bgColor="#FFFFFF"
            aria-label={`Dynamic entry QR for ticket ${ticketId}`}
          />
        </div>
      )}

      {/* 30-segment horizontal Box Office tick bar (no indigo ring) */}
      <div className="w-full max-w-[212px] space-y-2">
        <div className="flex gap-[2px]" aria-hidden="true">
          {Array.from({ length: TOTAL_TICKS }).map((_, idx) => {
            const filled = idx < windowState.secondsRemaining;
            return (
              <span
                key={idx}
                className={cn(
                  "h-2 flex-1 rounded-[1px] transition-colors",
                  filled ? (urgent ? "bg-red-500" : "bg-content") : "bg-border",
                )}
              />
            );
          })}
        </div>

        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-content-muted">New code in</span>
          <strong
            className={cn(
              "tabular",
              urgent ? "text-red-600 dark:text-red-400" : "text-content",
            )}
          >
            {windowState.secondsRemaining}s
          </strong>
        </div>

        <p className="text-center text-[11px] text-content-muted">
          Turn screen brightness up · Screenshots won&apos;t scan
        </p>
      </div>
    </div>
  );
}
