import React, { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import {
  DynamicQrResponseSchema,
  ErrorCode,
  type DynamicQrResponse,
} from "@urticketbuddy/contracts";
import { ApiError, api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { cn } from "@/lib/format";
import { queryKeys } from "@/lib/query";
import { Button, Skeleton } from "@/components/ui";
import { computeQrWindow, computeServerQrWindow } from "./qrWindow";

export interface DynamicQrCardProps {
  ticketId: string;
}

const DEFAULT_WINDOW_SECONDS = 30;
const REFETCH_BOUNDARY_BUFFER_MS = 50;
const MIN_REFETCH_INTERVAL_MS = 1000;

function isTerminalTicketStateError(error: unknown): error is ApiError {
  if (!(error instanceof ApiError)) {
    return false;
  }
  return (
    error.status === 400 ||
    error.status === 403 ||
    error.status === 404 ||
    error.code === ErrorCode.TICKET_ALREADY_USED ||
    error.code === ErrorCode.FORBIDDEN ||
    error.code === ErrorCode.TICKET_NOT_FOUND
  );
}

export function DynamicQrCard({ ticketId }: DynamicQrCardProps) {
  const qc = useQueryClient();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const serverClockOffsetRef = useRef<number>(0);

  const { data, error, isLoading, isError, refetch } =
    useQuery<DynamicQrResponse>({
      queryKey: queryKeys.tickets.dynamicQr(ticketId),
      queryFn: async () => {
        const raw = await api.get<unknown>(
          API_ENDPOINTS.tickets.dynamicQr(ticketId),
          {
            onResponseHeaders: (headers) => {
              const receivedAtMs = Date.now();
              const dateHeader = headers.get("date");
              if (dateHeader) {
                const parsedServerMs = Date.parse(dateHeader);
                if (!Number.isNaN(parsedServerMs)) {
                  serverClockOffsetRef.current = parsedServerMs - receivedAtMs;
                }
              }
              setNowMs(receivedAtMs);
            },
          },
        );
        return DynamicQrResponseSchema.parse(raw);
      },
      retry: (failureCount, err) => {
        if (isTerminalTicketStateError(err)) {
          return false;
        }
        return failureCount < 1;
      },
      staleTime: 0,
      gcTime: 0,
    });

  const terminalStateError = isTerminalTicketStateError(error) ? error : null;

  // When the backend rejects QR generation because the ticket was checked in,
  // revoked/voided, or transferred via resale, immediately sync wallet & resale caches.
  useEffect(() => {
    if (!terminalStateError) {
      return;
    }
    void qc.invalidateQueries({ queryKey: queryKeys.tickets.all });
    void qc.invalidateQueries({ queryKey: queryKeys.resale.all });
  }, [qc, terminalStateError]);

  // Schedule the next QR token rotation directly from the backend's `expiresAt` timestamp.
  useEffect(() => {
    if (!data || terminalStateError) {
      return;
    }
    const scheduleState = computeServerQrWindow({
      expiresAt: data.expiresAt,
      windowSeconds: data.windowSeconds,
      nowMs: Date.now(),
      serverClockOffsetMs: serverClockOffsetRef.current,
    });
    const delayMs = Math.max(
      MIN_REFETCH_INTERVAL_MS,
      scheduleState.remainingMs + REFETCH_BOUNDARY_BUFFER_MS,
    );
    const timeoutId = window.setTimeout(() => {
      void refetch();
    }, delayMs);
    return () => window.clearTimeout(timeoutId);
  }, [data, refetch, terminalStateError]);

  // 1-second UI tick purely to update the countdown display against backend `expiresAt`.
  useEffect(() => {
    if (terminalStateError) {
      return;
    }
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [terminalStateError]);

  const totalTicks =
    data?.windowSeconds && data.windowSeconds > 0
      ? data.windowSeconds
      : DEFAULT_WINDOW_SECONDS;

  const windowState = data
    ? computeServerQrWindow({
        expiresAt: data.expiresAt,
        windowSeconds: totalTicks,
        nowMs,
        serverClockOffsetMs: serverClockOffsetRef.current,
      })
    : computeQrWindow(nowMs, totalTicks);

  const urgent = windowState.secondsRemaining <= 5;

  return (
    <div className="flex flex-col items-center gap-3.5 rounded-md border border-border bg-surface p-4">
      {isLoading ? (
        <Skeleton className="h-48 w-48 rounded-sm" label="Loading QR pass" />
      ) : terminalStateError ? (
        <div
          role="alert"
          className="space-y-1.5 py-6 text-center text-xs font-medium text-amber-700 dark:text-amber-400"
        >
          <p>
            {terminalStateError.status === 403 ||
            terminalStateError.code === ErrorCode.FORBIDDEN
              ? "Ticket ownership transferred. Refreshing wallet…"
              : terminalStateError.message ||
                "This ticket is no longer active for entry. Refreshing wallet…"}
          </p>
        </div>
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

      {!terminalStateError && (
        <div className="w-full max-w-[212px] space-y-2">
          <div className="flex gap-[2px]" aria-hidden="true">
            {Array.from({ length: totalTicks }).map((_, idx) => {
              const filled = idx < windowState.secondsRemaining;
              return (
                <span
                  key={idx}
                  className={cn(
                    "h-2 flex-1 rounded-[1px] transition-colors",
                    filled
                      ? urgent
                        ? "bg-red-500"
                        : "bg-content"
                      : "bg-border",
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
      )}
    </div>
  );
}
