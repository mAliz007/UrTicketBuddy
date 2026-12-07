import React, { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BrowserQRCodeReader } from "@zxing/browser";
import {
  GateMetricsResponseSchema,
  GateScanRequestSchema,
  GateScanResponseSchema,
  ScanResult,
  type GateMetricsResponse,
  type GateScanResponse,
} from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { queryKeys } from "@/lib/query";
import { Badge, Button, Input } from "@/components/ui";

const RESULT_STYLES: Record<
  ScanResult,
  { bg: string; label: string; badge: "success" | "warning" | "danger" }
> = {
  [ScanResult.VALID]: {
    bg: "border-emerald-500 bg-emerald-500/15 text-emerald-400",
    label: "VALID ENTRY",
    badge: "success",
  },
  [ScanResult.USED]: {
    bg: "border-amber-500 bg-amber-500/15 text-amber-400",
    label: "ALREADY USED",
    badge: "warning",
  },
  [ScanResult.INVALID]: {
    bg: "border-red-500 bg-red-500/15 text-red-400",
    label: "INVALID TICKET",
    badge: "danger",
  },
  [ScanResult.EXPIRED]: {
    bg: "border-red-500 bg-red-500/15 text-red-400",
    label: "QR EXPIRED",
    badge: "danger",
  },
  [ScanResult.WRONG_EVENT]: {
    bg: "border-red-500 bg-red-500/15 text-red-400",
    label: "WRONG EVENT",
    badge: "danger",
  },
};

export function GateScannerPage() {
  const [eventId, setEventId] = useState(
    "00000000-0000-4000-8000-000000000101",
  );
  const [manualToken, setManualToken] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastScan, setLastScan] = useState<GateScanResponse | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);

  const scanMutation = useMutation({
    mutationFn: async (token: string) => {
      const payload = GateScanRequestSchema.parse({ token, eventId });
      const raw = await api.post<unknown>(API_ENDPOINTS.gate.scan, payload);
      return GateScanResponseSchema.parse(raw);
    },
    onSuccess: (res) => {
      setLastScan(res);
      setManualToken("");
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(res.result === ScanResult.VALID ? 120 : [80, 60, 80]);
      }
    },
  });

  const { data: metrics } = useQuery<GateMetricsResponse>({
    queryKey: [...queryKeys.gate.metrics(), eventId],
    queryFn: async () => {
      const raw = await api.get<unknown>(
        `${API_ENDPOINTS.gate.metrics}?eventId=${encodeURIComponent(eventId)}`,
      );
      return GateMetricsResponseSchema.parse(raw);
    },
    enabled: Boolean(eventId),
    retry: false,
  });

  useEffect(() => {
    if (!cameraActive || !videoRef.current) return;
    let cancelled = false;
    const reader = new BrowserQRCodeReader();
    reader
      .decodeFromVideoDevice(undefined, videoRef.current, (result) => {
        if (cancelled || !result) return;
        const text = result.getText();
        if (text && !scanMutation.isPending) {
          scanMutation.mutate(text);
        }
      })
      .then((controls) => {
        controlsRef.current = controls;
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError(
            "Camera unavailable. Use the manual token input fallback below.",
          );
          setCameraActive(false);
        }
      });

    return () => {
      cancelled = true;
      controlsRef.current?.stop();
      controlsRef.current = null;
    };
  }, [cameraActive]);

  const handleManualSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!manualToken.trim()) return;
    scanMutation.mutate(manualToken.trim());
  };

  const resultStyle = lastScan ? RESULT_STYLES[lastScan.result] : null;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-content">
          Turnstile Gate Scanner
        </h1>
        <p className="text-xs text-content-muted">
          Scan dynamic QR tickets via camera or manual token fallback. QR
          payloads are never logged or stored.
        </p>
      </header>

      <Input
        label="Active Event ID"
        value={eventId}
        onChange={(e) => setEventId(e.target.value)}
      />

      {lastScan && resultStyle && (
        <section
          role="status"
          aria-live="assertive"
          className={`space-y-2 rounded-2xl border-2 p-5 text-center ${resultStyle.bg}`}
        >
          <Badge variant={resultStyle.badge}>{resultStyle.label}</Badge>
          <p className="text-base font-bold">{lastScan.message}</p>
          {lastScan.seatId && (
            <p className="font-mono text-xs">Seat: {lastScan.seatId}</p>
          )}
        </section>
      )}

      <section className="space-y-3 rounded-2xl border border-border bg-surface-elevated p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-content">Camera Scanner</h2>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setCameraError(null);
              setCameraActive((prev) => !prev);
            }}
          >
            {cameraActive ? "Stop Camera" : "Start Camera"}
          </Button>
        </div>

        {cameraActive && (
          <video
            ref={videoRef}
            className="h-56 w-full rounded-xl bg-black object-cover"
            muted
            playsInline
          />
        )}
        {cameraError && (
          <p role="alert" className="text-xs text-amber-500">
            {cameraError}
          </p>
        )}
      </section>

      <form
        onSubmit={handleManualSubmit}
        className="space-y-3 rounded-2xl border border-border bg-surface-elevated p-4"
      >
        <h2 className="text-sm font-semibold text-content">
          Manual Token Fallback
        </h2>
        <Input
          label="QR Token"
          placeholder="Paste scanned token payload"
          value={manualToken}
          onChange={(e) => setManualToken(e.target.value)}
        />
        <Button
          type="submit"
          className="w-full"
          loading={scanMutation.isPending}
        >
          Verify &amp; Check In
        </Button>
      </form>

      {metrics && (
        <section className="grid grid-cols-3 gap-3 rounded-2xl border border-border bg-surface-elevated p-4 text-center text-xs">
          <div>
            <p className="text-content-muted">Valid</p>
            <p className="text-lg font-bold text-emerald-500">
              {metrics.validScans}
            </p>
          </div>
          <div>
            <p className="text-content-muted">Rejected</p>
            <p className="text-lg font-bold text-red-500">
              {metrics.rejectedScans}
            </p>
          </div>
          <div>
            <p className="text-content-muted">Velocity/min</p>
            <p className="text-lg font-bold text-content">
              {metrics.entryVelocityPerMinute}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

export default GateScannerPage;
