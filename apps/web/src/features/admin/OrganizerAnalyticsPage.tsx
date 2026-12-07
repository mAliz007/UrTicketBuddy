import React from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { OrganizerAnalyticsResponse } from "@urticketbuddy/contracts";
import { ApiError, api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { formatMoney } from "@/lib/format";
import { queryKeys } from "@/lib/query";
import { Badge, Skeleton } from "@/components/ui";

export function OrganizerAnalyticsPage() {
  const { eventId = "" } = useParams();

  const { data, isLoading, isError, error } =
    useQuery<OrganizerAnalyticsResponse>({
      queryKey: queryKeys.organizer.analytics(eventId),
      queryFn: () =>
        api.get<OrganizerAnalyticsResponse>(
          API_ENDPOINTS.organizer.analytics(eventId),
        ),
      enabled: Boolean(eventId),
      retry: false,
    });

  if (isLoading) {
    return <Skeleton className="h-72 w-full rounded-md" />;
  }

  if (error instanceof ApiError && error.status === 403) {
    return (
      <div
        role="alert"
        className="rounded-md border border-l-4 border-border border-l-amber-500 bg-surface-elevated p-6 text-sm font-medium text-amber-600 dark:text-amber-400"
      >
        403 Forbidden — You can only inspect analytics for events owned by your
        organizer tenant.
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div
        role="alert"
        className="rounded-md border border-l-4 border-border border-l-red-500 bg-surface-elevated p-6 text-sm font-medium text-red-600 dark:text-red-400"
      >
        Failed to load event analytics.
      </div>
    );
  }

  const holdDropOffPct =
    data.holdStats.held + data.holdStats.sold > 0
      ? Math.round(
          (data.holdStats.held / (data.holdStats.held + data.holdStats.sold)) *
            100,
        )
      : 0;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-strong pb-6">
        <div className="space-y-2">
          <p className="eyebrow">Box Office Telemetry</p>
          <h1 className="display-xl text-3xl text-content sm:text-4xl">
            Event Analytics
          </h1>
          <p className="font-mono text-xs text-content-muted">
            Event {data.eventId}
          </p>
        </div>
        <Badge variant="brand">Live Ledger</Badge>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-border-strong bg-surface-elevated p-4">
          <p className="label-mono">Gross Revenue</p>
          <p className="display-xl tabular mt-2 text-3xl text-content">
            {formatMoney(data.totalRevenue)}
          </p>
        </div>
        <div className="rounded-md border border-border-strong bg-surface-elevated p-4">
          <p className="label-mono">Occupancy</p>
          <p className="display-xl tabular mt-2 text-2xl text-content">
            {data.ticketsSold} / {data.totalCapacity}
          </p>
          <p className="mt-1 font-mono text-xs text-content-muted tabular">
            {Math.round(data.occupancyRate * 100)}% sold
          </p>
        </div>
        <div className="rounded-md border border-border-strong bg-surface-elevated p-4">
          <p className="label-mono">Hold Drop-Off Rate</p>
          <p className="display-xl tabular mt-2 text-3xl text-content">
            {holdDropOffPct}%
          </p>
        </div>
        <div className="rounded-md border border-border-strong bg-surface-elevated p-4">
          <p className="label-mono">Resale Volume</p>
          <p className="display-xl tabular mt-2 text-3xl text-content">
            {formatMoney(data.resaleStats.totalResaleVolume)}
          </p>
          <p className="mt-1 font-mono text-xs text-content-muted tabular">
            {data.resaleStats.activeListings} active ·{" "}
            {data.resaleStats.soldListings} sold
          </p>
        </div>
      </div>

      <section className="space-y-4 rounded-md border border-border bg-surface-elevated p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-extrabold text-content">
            Entry Velocity (5-Minute Buckets)
          </h2>
          <Badge variant="neutral">Turnstiles</Badge>
        </div>

        {data.entryVelocity.length === 0 ? (
          <div className="rounded border border-dashed border-border p-10 text-center text-sm text-content-muted">
            No gate check-ins recorded yet. Entry velocity buckets will appear
            once doors open.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.entryVelocity}>
                <XAxis
                  dataKey="timestamp"
                  tick={{
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 11,
                    fill: "#6A6458",
                  }}
                  axisLine={{ stroke: "#D8D0BF" }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 11,
                    fill: "#6A6458",
                  }}
                  axisLine={{ stroke: "#D8D0BF" }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#17150F",
                    border: "1px solid #3A362E",
                    borderRadius: "3px",
                    color: "#F3EFE6",
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="count" fill="#FF4F14" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}

export default OrganizerAnalyticsPage;
