import React, { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { usePublicEvents } from "@/features/events/eventsApi";
import { Badge, Button, Input, Select } from "@/components/ui";

const RESULT_STYLES: Record<
  ScanResult,
  { bg: string; label: string; badge: "success" | "warning" | "danger" }
> = {
  [ScanResult.VALID]: {
    bg: "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    label: "VALID ENTRY",
    badge: "success",
  },
  [ScanResult.USED]: {
    bg: "border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-400",
    label: "ALREADY USED",
    badge: "warning",
  },
  [ScanResult.INVALID]: {
    bg: "border-red-500 bg-red-500/15 text-red-700 dark:text-red-400",
    label: "INVALID TICKET",
    badge: "danger",
  },
  [ScanResult.EXPIRED]: {
    bg: "border-red-500 bg-red-500/15 text-red-700 dark:text-red-400",
    label: "QR EXPIRED",
    badge: "danger",
  },
  [ScanResult.WRONG_EVENT]: {
    bg: "border-red-500 bg-red-500/15 text-red-700 dark:text-red-400",
    label: "WRONG EVENT",
    badge: "danger",
  },
};

export function GateScannerPage() {
  const qc = useQueryClient();
  const [eventId, setEventId] = useState(
    "00000000-0000-4000-8000-000000000101",
  );
  const [manualToken, setManualToken] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastScan, setLastScan] = useState<GateScanResponse | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);
  const lastDecodedRef = useRef<{ token: string; at: number }>({
    token: "",
    at: 0,
  });

  const { data: eventsData } = usePublicEvents({ page: 1, pageSize: 50 });
  const eventOptions = (eventsData?.items ?? []).map((ev) => ({
    value: ev.id,
    label: `${ev.title}${ev.venueName ? ` (${ev.venueName})` : ""}`,
  }));

  useEffect(() => {
    const firstId = eventsData?.items?.[0]?.id;
    if (firstId && eventId === "00000000-0000-4000-8000-000000000101") {
      setEventId(firstId);
    }
  }, [eventsData, eventId]);

  const scanMutation = useMutation({
    mutationFn: async (token: string) => {
      const payload = GateScanRequestSchema.parse({ token, eventId });
      const raw = await api.post<unknown>(API_ENDPOINTS.gate.scan, payload);
      return GateScanResponseSchema.parse(raw);
    },
    onSuccess: (res) => {
      setScanError(null);
      setLastScan(res);
      setManualToken("");
      void qc.invalidateQueries({ queryKey: queryKeys.gate.metrics() });
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(res.result === ScanResult.VALID ? 120 : [80, 60, 80]);
      }
    },
    onError: (err) => {
      setLastScan(null);
      setScanError(
        err instanceof Error
          ? err.message
          : "Scan verification failed. Check network or event ID.",
      );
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
    if (typeof window !== "undefined" && window.isSecureContext === false) {
      setCameraError(
        "Camera requires HTTPS (or localhost). Use the manual token input fallback below on plain HTTP.",
      );
      setCameraActive(false);
      return;
    }

    let cancelled = false;
    const reader = new BrowserQRCodeReader();
    reader
      .decodeFromVideoDevice(undefined, videoRef.current, (result) => {
        if (cancelled || !result) return;
        const text = result.getText();
        const now = Date.now();
        if (
          text &&
          !scanMutation.isPending &&
          (text !== lastDecodedRef.current.token ||
            now - lastDecodedRef.current.at > 4000)
        ) {
          lastDecodedRef.current = { token: text, at: now };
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
      <header className="space-y-1.5 border-b border-border-strong pb-4">
        <p className="eyebrow">Entry Verification</p>
        <h1 className="heading-xl text-2xl text-content sm:text-3xl">
          Turnstile Gate Scanner
        </h1>
        <p className="text-xs text-content-muted">
          Scan dynamic QR tickets via camera or manual token fallback. QR
          payloads are never logged or stored.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        {eventOptions.length > 0 && (
          <Select
            label="Quick-Select Published Event"
            placeholder="Select a published event..."
            value={
              eventOptions.some((opt) => opt.value === eventId) ? eventId : ""
            }
            onChange={(e) => {
              if (e.target.value) setEventId(e.target.value);
            }}
            options={eventOptions}
          />
        )}
        <Input
          label="Active Event ID"
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          className="font-mono text-xs"
        />
      </div>

      {scanError && (
        <section
          role="alert"
          className="rounded-md border border-l-4 border-border border-l-red-500 bg-red-500/10 p-4 text-sm font-medium text-red-600 dark:text-red-400"
        >
          {scanError}
        </section>
      )}

      {lastScan && resultStyle && (
        <section
          role="status"
          aria-live="assertive"
          className={`space-y-2 rounded-md border-2 p-6 text-center ${resultStyle.bg}`}
        >
          <Badge variant={resultStyle.badge}>{resultStyle.label}</Badge>
          <p className="font-display text-lg font-extrabold">
            {lastScan.message}
          </p>
          {lastScan.seatId && (
            <p className="font-mono text-xs font-bold">
              Seat: {lastScan.seatId}
            </p>
          )}
        </section>
      )}

      {/* High-contrast Camera Viewfinder with vermilion corner brackets */}
      <section className="space-y-3 rounded-md border border-ink-line bg-ink p-4 text-paper">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs font-bold uppercase tracking-label text-paper">
            Camera Scanner
          </h2>
          <Button
            size="sm"
            variant={cameraActive ? "danger" : "primary"}
            onClick={() => {
              setCameraError(null);
              setCameraActive((prev) => !prev);
            }}
          >
            {cameraActive ? "Stop Camera" : "Start Camera"}
          </Button>
        </div>

        <div className="relative overflow-hidden rounded-sm border border-ink-line bg-ink-soft">
          {cameraActive ? (
            <video
              ref={videoRef}
              className="h-56 w-full object-cover"
              muted
              playsInline
            />
          ) : (
            <div className="dot-grid-ink grid h-40 place-items-center font-mono text-xs text-paper-dim">
              CAMERA STANDBY · TAP START CAMERA
            </div>
          )}
          {/* Targeting corner brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-3 h-4 w-4 border-l-2 border-t-2 border-accent-fill"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-3 h-4 w-4 border-r-2 border-t-2 border-accent-fill"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b-2 border-l-2 border-accent-fill"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-accent-fill"
          />
        </div>

        {cameraError && (
          <p role="alert" className="font-mono text-xs text-amber-400">
            {cameraError}
          </p>
        )}
      </section>

      <form
        onSubmit={handleManualSubmit}
        className="space-y-3 rounded-md border border-border bg-surface-elevated p-5"
      >
        <h2 className="font-display text-sm font-extrabold text-content">
          Manual Token Fallback
        </h2>
        <Input
          label="QR Token"
          placeholder="Paste scanned token payload"
          value={manualToken}
          onChange={(e) => setManualToken(e.target.value)}
          className="font-mono text-xs"
        />
        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={scanMutation.isPending}
        >
          Verify &amp; Check In
        </Button>
      </form>

      {metrics && (
        <section className="grid grid-cols-3 overflow-hidden rounded-md border border-border-strong bg-surface-elevated text-center">
          <div className="p-3.5">
            <p className="label-mono">Valid</p>
            <p className="display-xl tabular mt-1 text-2xl text-emerald-600 dark:text-emerald-400">
              {metrics.validScans}
            </p>
          </div>
          <div className="border-x border-border p-3.5">
            <p className="label-mono">Rejected</p>
            <p className="display-xl tabular mt-1 text-2xl text-red-600 dark:text-red-400">
              {metrics.rejectedScans}
            </p>
          </div>
          <div className="p-3.5">
            <p className="label-mono">Velocity/min</p>
            <p className="display-xl tabular mt-1 text-2xl text-content">
              {metrics.entryVelocityPerMinute}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

export default GateScannerPage;
