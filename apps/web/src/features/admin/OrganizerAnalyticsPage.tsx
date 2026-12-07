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
import { Skeleton } from "@/components/ui";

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
    return <Skeleton className="h-72 w-full rounded-2xl" />;
  }

  if (error instanceof ApiError && error.status === 403) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-amber-500/40 bg-surface-elevated p-6 text-sm text-amber-500"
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
        className="rounded-2xl border border-red-500/40 bg-surface-elevated p-6 text-sm text-red-500"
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
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-content">Event Analytics</h1>
        <p className="font-mono text-xs text-content-muted">
          Event {data.eventId}
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-surface-elevated p-4">
          <p className="text-xs text-content-muted">Gross Revenue</p>
          <p className="mt-1 text-2xl font-bold text-content">
            {formatMoney(data.totalRevenue)}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface-elevated p-4">
          <p className="text-xs text-content-muted">Occupancy</p>
          <p className="mt-1 text-2xl font-bold text-content">
            {data.ticketsSold} / {data.totalCapacity} (
            {Math.round(data.occupancyRate * 100)}%)
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface-elevated p-4">
          <p className="text-xs text-content-muted">Hold Drop-Off Rate</p>
          <p className="mt-1 text-2xl font-bold text-content">
            {holdDropOffPct}%
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface-elevated p-4">
          <p className="text-xs text-content-muted">Resale Volume</p>
          <p className="mt-1 text-2xl font-bold text-content">
            {formatMoney(data.resaleStats.totalResaleVolume)}
          </p>
          <p className="text-xs text-content-muted">
            {data.resaleStats.activeListings} active &middot;{" "}
            {data.resaleStats.soldListings} sold
          </p>
        </div>
      </div>

      <section className="space-y-3 rounded-2xl border border-border bg-surface-elevated p-5">
        <h2 className="text-base font-semibold text-content">
          Entry Velocity (5-Minute Buckets)
        </h2>
        {data.entryVelocity.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-content-muted">
            No gate check-ins recorded yet. Entry velocity buckets will appear
            once doors open.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.entryVelocity}>
                <XAxis dataKey="timestamp" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}

export default OrganizerAnalyticsPage;
