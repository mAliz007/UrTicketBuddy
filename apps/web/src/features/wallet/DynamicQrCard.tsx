import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import {
  DynamicQrResponseSchema,
  type DynamicQrResponse,
} from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { queryKeys } from "@/lib/query";
import { Skeleton } from "@/components/ui";
import { computeQrWindow } from "./qrWindow";

export interface DynamicQrCardProps {
  ticketId: string;
}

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

  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference - (windowState.progressPercent / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface p-4">
      {isLoading ? (
        <Skeleton className="h-44 w-44 rounded-lg" />
      ) : isError || !data ? (
        <div role="alert" className="text-center text-xs text-red-500">
          <p>Could not refresh dynamic QR code.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-1 underline"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="rounded-xl bg-white p-3">
          <QRCodeSVG
            value={data.token}
            size={172}
            level="M"
            aria-label={`Dynamic entry QR for ticket ${ticketId}`}
          />
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-content-muted">
        <svg width="44" height="44" className="-rotate-90" aria-hidden="true">
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            className="opacity-20"
          />
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke="#6366f1"
            strokeWidth="3"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span>
          Rotates in{" "}
          <strong className="text-content">
            {windowState.secondsRemaining}s
          </strong>
        </span>
      </div>
    </div>
  );
}
