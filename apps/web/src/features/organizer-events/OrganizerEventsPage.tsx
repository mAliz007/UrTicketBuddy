import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
  ErrorCode,
  TicketTierInputSchema,
  UserRole,
} from "@urticketbuddy/contracts";
import { ApiError, api } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { API_ENDPOINTS } from "@/lib/endpoints";
import {
  formatLocalDateTime,
  formatMoney,
  parseMajorToMinor,
} from "@/lib/format";
import { queryKeys } from "@/lib/query";
import {
  Badge,
  Button,
  Input,
  Modal,
  Select,
  Skeleton,
  buttonClasses,
} from "@/components/ui";

export interface OrganizerEventRecord {
  id: string;
  name: string;
  title?: string;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED";
  startTime: string;
  venueId: string;
  venueName?: string;
  availableSeats?: number;
  totalSeats?: number;
}

interface EventsListResponse {
  items: OrganizerEventRecord[];
  page: number;
  pageSize: number;
  total: number;
}

const STATUS_FILTERS = [
  { value: "", label: "All statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Published" },
  { value: "CANCELLED", label: "Cancelled" },
];

const DEFAULT_PLACEHOLDER_VENUE_ID = "00000000-0000-4000-8000-000000000099";

interface VenueSummary {
  id: string;
  name: string;
  location: string;
}

export function OrganizerEventsPage() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [searchParams] = useSearchParams();
  const queryVenueId = searchParams.get("venueId") ?? "";

  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(Boolean(queryVenueId));
  const [name, setName] = useState("");
  const [venueId, setVenueId] = useState(
    queryVenueId || DEFAULT_PLACEHOLDER_VENUE_ID,
  );
  const [startTime, setStartTime] = useState("");
  const [tierName, setTierName] = useState("General Admission");
  const [tierPrice, setTierPrice] = useState("5000.00");
  const [formError, setFormError] = useState<string | null>(null);
  const [publishTarget, setPublishTarget] =
    useState<OrganizerEventRecord | null>(null);
  const [actionBanner, setActionBanner] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);

  const organizerFilterId =
    user?.role === UserRole.ORGANIZER
      ? (user.organizerTenantId ?? user.id)
      : undefined;

  const { data: venuesData } = useQuery<{ items: VenueSummary[] }>({
    queryKey: [queryKeys.venues.all, "list"],
    queryFn: () =>
      api.get<{ items: VenueSummary[] }>(API_ENDPOINTS.venues.list),
    retry: false,
  });

  const savedVenues = venuesData?.items ?? [];

  useEffect(() => {
    if (
      !queryVenueId &&
      venueId === DEFAULT_PLACEHOLDER_VENUE_ID &&
      savedVenues.length > 0
    ) {
      setVenueId(savedVenues[0].id);
    }
  }, [queryVenueId, savedVenues, venueId]);

  const pageSize = 10;
  const { data, isLoading, isError, error } = useQuery({
    queryKey: queryKeys.events.list({
      scope: "organizer",
      organizerId: organizerFilterId ?? "all",
      status: statusFilter,
      page,
    }),
    queryFn: () => {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });
      if (statusFilter) qs.set("status", statusFilter);
      if (organizerFilterId) qs.set("organizerId", organizerFilterId);
      return api.get<EventsListResponse>(
        `${API_ENDPOINTS.events.list}?${qs.toString()}`,
      );
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!name.trim()) {
        throw new Error("Event title is required");
      }
      if (!startTime) {
        throw new Error("Event start date and time are required");
      }
      const parsedPriceMinor = parseMajorToMinor(tierPrice);
      if (parsedPriceMinor === null) {
        throw new Error(
          "Enter a valid ticket price with up to 2 decimal places",
        );
      }
      const tierCheck = TicketTierInputSchema.safeParse({
        name: tierName.trim(),
        priceMinor: parsedPriceMinor,
        currency: "PKR",
      });
      if (!tierCheck.success) {
        throw new Error(
          tierCheck.error.issues[0]?.message ?? "Invalid ticket tier",
        );
      }
      return api.post<OrganizerEventRecord>(API_ENDPOINTS.events.list, {
        name: name.trim(),
        venueId,
        startTime: new Date(startTime).toISOString(),
        ticketTiers: [tierCheck.data],
      });
    },
    onSuccess: () => {
      setFormError(null);
      setFormOpen(false);
      setName("");
      setStartTime("");
      setActionBanner({ tone: "ok", text: "Draft event created." });
      void qc.invalidateQueries({ queryKey: queryKeys.events.all });
    },
    onError: (err) => {
      setFormError(
        err instanceof Error ? err.message : "Failed to create event",
      );
    },
  });

  const publishMutation = useMutation({
    mutationFn: (eventId: string) =>
      api.post(API_ENDPOINTS.events.publish(eventId)),
    onSuccess: () => {
      setPublishTarget(null);
      setActionBanner({
        tone: "ok",
        text: "Event published. Layout structure is now locked.",
      });
      void qc.invalidateQueries({ queryKey: queryKeys.events.all });
    },
    onError: (err) => {
      setPublishTarget(null);
      if (
        err instanceof ApiError &&
        (err.status === 409 || err.code === ErrorCode.STRUCTURE_LOCKED)
      ) {
        setActionBanner({
          tone: "error",
          text: "Layout structure is locked (409 STRUCTURE_LOCKED). Price edits remain allowed until first sale.",
        });
      } else {
        setActionBanner({
          tone: "error",
          text: err instanceof Error ? err.message : "Publish failed",
        });
      }
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (eventId: string) =>
      api.patch(API_ENDPOINTS.events.update(eventId), { status: "CANCELLED" }),
    onSuccess: () => {
      setActionBanner({ tone: "ok", text: "Event cancelled." });
      void qc.invalidateQueries({ queryKey: queryKeys.events.all });
    },
    onError: (err) => {
      setActionBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Cancel failed",
      });
    },
  });

  const isForbidden = error instanceof ApiError && error.status === 403;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-strong pb-6">
        <div className="space-y-2">
          <p className="eyebrow">Schedule &amp; Publishing</p>
          <h1 className="display-xl text-3xl text-content sm:text-4xl">
            My Events
          </h1>
          <p className="text-sm text-content-muted">
            Create, edit, publish, and monitor live availability for your
            tenant&apos;s events.
          </p>
        </div>
        <Button onClick={() => setFormOpen((prev) => !prev)}>
          {formOpen ? "Close Form" : "+ Create Event"}
        </Button>
      </header>

      {actionBanner && (
        <div
          role={actionBanner.tone === "error" ? "alert" : "status"}
          className={`rounded-md border border-l-4 border-border bg-surface-elevated px-4 py-3 text-sm font-medium ${
            actionBanner.tone === "error"
              ? "border-l-red-500 text-red-600 dark:text-red-400"
              : "border-l-emerald-500 text-emerald-600 dark:text-emerald-400"
          }`}
        >
          {actionBanner.text}
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4 overflow-hidden rounded-md border border-border-strong bg-surface-elevated"
        >
          <div className="bg-ink px-5 py-3.5 text-paper">
            <h2 className="font-display text-base font-extrabold text-paper">
              New Draft Event
            </h2>
          </div>

          <div className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Event title"
                placeholder="Summer Rock Festival"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {savedVenues.length > 0 && (
                <Select
                  label="Select Saved Venue"
                  value={
                    savedVenues.some((v) => v.id === venueId) ? venueId : ""
                  }
                  onChange={(e) => {
                    if (e.target.value) setVenueId(e.target.value);
                  }}
                  options={savedVenues.map((v) => ({
                    value: v.id,
                    label: `${v.name} (${v.location})`,
                  }))}
                />
              )}
              <Input
                label="Venue ID"
                value={venueId}
                onChange={(e) => setVenueId(e.target.value)}
                className="font-mono text-xs"
              />
              <Input
                label="Start date & time"
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  label="Default Tier"
                  value={tierName}
                  onChange={(e) => setTierName(e.target.value)}
                />
                <Input
                  label="Ticket Price"
                  type="number"
                  min="0"
                  step="0.01"
                  unit="PKR"
                  value={tierPrice}
                  onChange={(e) => setTierPrice(e.target.value)}
                />
              </div>
            </div>
            <p className="font-mono text-xs text-content-muted tabular">
              Display preview: {formatMoney(parseMajorToMinor(tierPrice) ?? 0)}
            </p>
            {formError && (
              <p
                role="alert"
                className="rounded border border-l-4 border-border border-l-red-500 bg-red-500/10 p-3 text-xs font-medium text-red-600 dark:text-red-400"
              >
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={createMutation.isPending}>
                Save Draft Event
              </Button>
            </div>
          </div>
        </form>
      )}

      <div className="max-w-xs">
        <Select
          label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          options={STATUS_FILTERS}
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-md" />
          <Skeleton className="h-20 w-full rounded-md" />
        </div>
      ) : isForbidden ? (
        <div
          role="alert"
          className="rounded-md border border-l-4 border-border border-l-amber-500 bg-surface-elevated p-6 text-sm font-medium text-amber-600 dark:text-amber-400"
        >
          You can only view and manage events owned by your organizer tenant
          (403 Forbidden).
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="rounded-md border border-l-4 border-border border-l-red-500 bg-surface-elevated p-6 text-sm font-medium text-red-600 dark:text-red-400"
        >
          Could not load organizer events.
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-surface-elevated p-10 text-center text-sm text-content-muted">
          No events found for this filter.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="divide-y divide-border overflow-hidden rounded-md border border-border bg-surface-elevated">
            {data.items.map((ev) => (
              <article
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-extrabold text-content">
                      {ev.name || ev.title}
                    </h2>
                    <Badge
                      variant={
                        ev.status === "PUBLISHED"
                          ? "success"
                          : ev.status === "CANCELLED"
                            ? "danger"
                            : "neutral"
                      }
                    >
                      {ev.status}
                    </Badge>
                  </div>
                  <p className="font-mono text-xs text-content-muted tabular">
                    {ev.startTime ? formatLocalDateTime(ev.startTime) : "TBD"}
                    {ev.totalSeats !== undefined
                      ? ` · ${ev.availableSeats ?? 0}/${ev.totalSeats} seats available`
                      : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/organizer/analytics/${ev.id}`}
                    className={buttonClasses("secondary", "sm")}
                  >
                    Analytics
                  </Link>
                  {ev.status === "DRAFT" && (
                    <Button size="sm" onClick={() => setPublishTarget(ev)}>
                      Publish
                    </Button>
                  )}
                  {ev.status !== "CANCELLED" && (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => cancelMutation.mutate(ev.id)}
                    >
                      Cancel Event
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>

          <nav
            aria-label="Organizer events pagination"
            className="flex items-center justify-between border-t border-border-strong pt-4"
          >
            <Button
              size="sm"
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="font-mono text-xs uppercase tracking-label text-content-muted tabular">
              Page {page} of {totalPages}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </nav>
        </div>
      )}

      <Modal
        open={Boolean(publishTarget)}
        onClose={() => setPublishTarget(null)}
        title="Publish event & lock venue layout?"
      >
        <p className="text-sm leading-relaxed text-content-muted">
          Publishing{" "}
          <strong className="text-content">
            {publishTarget?.name || publishTarget?.title}
          </strong>{" "}
          will permanently lock its venue layout structure (409{" "}
          <code>STRUCTURE_LOCKED</code>). Price edits stay allowed until the
          first ticket sale.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setPublishTarget(null)}
          >
            Back
          </Button>
          <Button
            size="sm"
            loading={publishMutation.isPending}
            onClick={() =>
              publishTarget && publishMutation.mutate(publishTarget.id)
            }
          >
            Confirm Publish
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default OrganizerEventsPage;
