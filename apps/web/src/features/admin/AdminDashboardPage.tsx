import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import {
  UpdateCommissionRateSchema,
  type CommissionSettingsResponse,
  type PaginatedAuditLogs,
} from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { formatLocalDateTime, formatMoney } from "@/lib/format";
import { queryKeys } from "@/lib/query";
import { Badge, Button, Input, Modal, Select, Skeleton } from "@/components/ui";

type AdminTab =
  "applications" | "users" | "orders" | "tickets" | "settings" | "audit";

interface AdminOverviewResponse {
  users: { total: number; organizers: number; suspended: number };
  applications: { pending: number };
  events: { total: number; published: number };
  orders: {
    total: number;
    flagged: number;
    grossVolumeMinor: number;
    currency: string;
  };
  tickets: { issued: number; checkedIn: number; revoked: number };
  resale: { active: number; sold: number };
  commissionRatePercent: number;
}

interface AdminApplicationItem {
  id: string;
  userId: string;
  organizationName: string;
  contactEmail: string;
  venueDescription: string | null;
  status: string;
  rejectionReason: string | null;
  createdAt: string;
  applicant: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  } | null;
}

interface AdminUserItem {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  organizerTenantId: string | null;
  isSuspended: boolean;
  createdAt: string;
}

interface AdminOrderItem {
  id: string;
  userId: string;
  buyer: { email: string; firstName: string; lastName: string } | null;
  eventId: string;
  eventName: string | null;
  totalAmountMinor: number;
  currency: string;
  status: string;
  paymentGatewayRef: string | null;
  createdAt: string;
}

interface AdminTicketItem {
  id: string;
  eventId: string;
  eventName: string | null;
  eventSeatId: string;
  seatCode: string | null;
  orderId: string;
  ownerId: string;
  owner: { email: string; firstName: string; lastName: string } | null;
  status: string;
  seedVersion: number;
  faceValueMinor: number;
  createdAt: string;
}

interface PaginatedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

type ConfirmAction =
  | {
      kind: "revoke-ticket";
      targetId: string;
      label: string;
      defaultReason: string;
      reasonRequired?: boolean;
    }
  | {
      kind: "suspend-user";
      targetId: string;
      label: string;
      defaultReason: string;
      reasonRequired?: boolean;
    }
  | {
      kind: "reject-organizer";
      targetId: string;
      label: string;
      defaultReason: string;
      reasonRequired?: boolean;
    }
  | {
      kind: "flag-order";
      targetId: string;
      label: string;
      defaultReason: string;
      reasonRequired?: boolean;
    };

function statusBadgeVariant(
  status: string,
): "success" | "warning" | "danger" | "neutral" | "brand" {
  switch (status.toUpperCase()) {
    case "APPROVED":
    case "CONFIRMED":
    case "ISSUED":
    case "CHECKED_IN":
    case "ACTIVE":
      return "success";
    case "PENDING":
      return "warning";
    case "REJECTED":
    case "FLAGGED":
    case "REVOKED":
    case "SUSPENDED":
      return "danger";
    case "ADMIN":
      return "brand";
    default:
      return "neutral";
  }
}

function shortRef(id: string): string {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

export function AdminDashboardPage() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<AdminTab>("applications");

  // Filters & pagination per tab
  const [appStatus, setAppStatus] = useState("ALL");
  const [appPage, setAppPage] = useState(1);

  const [userSearchInput, setUserSearchInput] = useState("");
  const [userQuery, setUserQuery] = useState("");
  const [userRole, setUserRole] = useState("ALL");
  const [userPage, setUserPage] = useState(1);

  const [orderStatus, setOrderStatus] = useState("ALL");
  const [orderPage, setOrderPage] = useState(1);

  const [ticketStatus, setTicketStatus] = useState("ALL");
  const [ticketPage, setTicketPage] = useState(1);

  const [actionFilter, setActionFilter] = useState("");
  const [auditPage, setAuditPage] = useState(1);

  // Commission & manual UUID fallback
  const [commissionInput, setCommissionInput] = useState("10");
  const [manualTicketId, setManualTicketId] = useState("");
  const [manualTicketReason, setManualTicketReason] = useState("");

  // Confirmation modal & banner
  const [pendingConfirm, setPendingConfirm] = useState<ConfirmAction | null>(
    null,
  );
  const [confirmReason, setConfirmReason] = useState("");
  const [banner, setBanner] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);

  const { data: overview, isLoading: overviewLoading } =
    useQuery<AdminOverviewResponse>({
      queryKey: queryKeys.admin.overview(),
      queryFn: () =>
        api.get<AdminOverviewResponse>(API_ENDPOINTS.admin.overview),
      retry: false,
    });

  const { data: commissionData } = useQuery<CommissionSettingsResponse>({
    queryKey: queryKeys.admin.commission(),
    queryFn: () =>
      api.get<CommissionSettingsResponse>(API_ENDPOINTS.admin.commission),
    retry: false,
  });

  useEffect(() => {
    if (commissionData?.commissionRatePercent !== undefined) {
      setCommissionInput(String(commissionData.commissionRatePercent));
    }
  }, [commissionData]);

  const {
    data: appsData,
    isLoading: appsLoading,
    isError: appsError,
  } = useQuery<PaginatedResponse<AdminApplicationItem>>({
    queryKey: queryKeys.admin.applications({
      status: appStatus,
      page: appPage,
    }),
    queryFn: () => {
      const qs = new URLSearchParams({
        page: String(appPage),
        pageSize: "10",
      });
      if (appStatus !== "ALL") qs.set("status", appStatus);
      return api.get<PaginatedResponse<AdminApplicationItem>>(
        `${API_ENDPOINTS.admin.organizerApplications}?${qs.toString()}`,
      );
    },
    enabled: activeTab === "applications",
    retry: false,
  });

  const {
    data: usersData,
    isLoading: usersLoading,
    isError: usersError,
  } = useQuery<PaginatedResponse<AdminUserItem>>({
    queryKey: queryKeys.admin.users({
      q: userQuery,
      role: userRole,
      page: userPage,
    }),
    queryFn: () => {
      const qs = new URLSearchParams({
        page: String(userPage),
        pageSize: "12",
      });
      if (userQuery.trim()) qs.set("q", userQuery.trim());
      if (userRole !== "ALL") qs.set("role", userRole);
      return api.get<PaginatedResponse<AdminUserItem>>(
        `${API_ENDPOINTS.admin.users}?${qs.toString()}`,
      );
    },
    enabled: activeTab === "users",
    retry: false,
  });

  const {
    data: ordersData,
    isLoading: ordersLoading,
    isError: ordersError,
  } = useQuery<PaginatedResponse<AdminOrderItem>>({
    queryKey: queryKeys.admin.orders({
      status: orderStatus,
      page: orderPage,
    }),
    queryFn: () => {
      const qs = new URLSearchParams({
        page: String(orderPage),
        pageSize: "12",
      });
      if (orderStatus !== "ALL") qs.set("status", orderStatus);
      return api.get<PaginatedResponse<AdminOrderItem>>(
        `${API_ENDPOINTS.admin.orders}?${qs.toString()}`,
      );
    },
    enabled: activeTab === "orders",
    retry: false,
  });

  const {
    data: ticketsData,
    isLoading: ticketsLoading,
    isError: ticketsError,
  } = useQuery<PaginatedResponse<AdminTicketItem>>({
    queryKey: queryKeys.admin.tickets({
      status: ticketStatus,
      page: ticketPage,
    }),
    queryFn: () => {
      const qs = new URLSearchParams({
        page: String(ticketPage),
        pageSize: "12",
      });
      if (ticketStatus !== "ALL") qs.set("status", ticketStatus);
      return api.get<PaginatedResponse<AdminTicketItem>>(
        `${API_ENDPOINTS.admin.tickets}?${qs.toString()}`,
      );
    },
    enabled: activeTab === "tickets",
    retry: false,
  });

  const { data: auditData, isLoading: auditLoading } =
    useQuery<PaginatedAuditLogs>({
      queryKey: queryKeys.admin.auditLogs({
        action: actionFilter,
        page: auditPage,
      }),
      queryFn: () => {
        const qs = new URLSearchParams({
          page: String(auditPage),
          pageSize: "10",
        });
        if (actionFilter.trim()) qs.set("action", actionFilter.trim());
        return api.get<PaginatedAuditLogs>(
          `${API_ENDPOINTS.admin.auditLogs}?${qs.toString()}`,
        );
      },
      enabled: activeTab === "audit",
      retry: false,
    });

  const commissionMutation = useMutation({
    mutationFn: async () => {
      const parsed = UpdateCommissionRateSchema.parse({
        commissionRatePercent: Number(commissionInput),
      });
      return api.put(API_ENDPOINTS.admin.commission, parsed);
    },
    onSuccess: () => {
      setBanner({ tone: "ok", text: "Global resale commission updated." });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.all });
    },
    onError: (err) => {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Invalid commission rate",
      });
    },
  });

  const approveOrganizerMutation = useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason?: string }) =>
      api.patch(API_ENDPOINTS.admin.approveOrganizer(userId), {
        reason: reason || undefined,
      }),
    onSuccess: () => {
      setBanner({
        tone: "ok",
        text: "Organizer approved and granted partner permissions.",
      });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.all });
    },
    onError: (err) => {
      setBanner({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Failed to approve organizer",
      });
    },
  });

  const executeConfirmedMutation = useMutation({
    mutationFn: async ({
      action,
      reason,
    }: {
      action: ConfirmAction;
      reason: string;
    }) => {
      const trimmed = reason.trim();
      if (action.kind === "flag-order") {
        return api.patch(API_ENDPOINTS.admin.flagOrder(action.targetId), {
          reason: trimmed || undefined,
        });
      }
      if (action.kind === "revoke-ticket") {
        return api.delete(API_ENDPOINTS.admin.revokeTicket(action.targetId), {
          body: { reason: trimmed || action.defaultReason },
        });
      }
      if (action.kind === "suspend-user") {
        return api.patch(API_ENDPOINTS.admin.suspendUser(action.targetId), {
          reason: trimmed || undefined,
        });
      }
      return api.patch(API_ENDPOINTS.admin.rejectOrganizer(action.targetId), {
        reason: trimmed || undefined,
      });
    },
    onSuccess: (_res, { action }) => {
      setPendingConfirm(null);
      setConfirmReason("");
      if (action.kind === "revoke-ticket") {
        setManualTicketId("");
        setManualTicketReason("");
      }
      setBanner({
        tone: "ok",
        text: `Action ${action.kind} completed and logged to audit trail.`,
      });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.all });
    },
    onError: (err) => {
      setPendingConfirm(null);
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Admin action failed",
      });
    },
  });

  const openConfirm = (action: ConfirmAction) => {
    setConfirmReason(action.defaultReason);
    setPendingConfirm(action);
  };

  const pendingAppsCount = overview?.applications.pending ?? 0;
  const currency = overview?.orders.currency ?? "PKR";

  const tabs: Array<{ id: AdminTab; label: string; count?: number }> = [
    {
      id: "applications",
      label: "Partner Requests",
      count: pendingAppsCount > 0 ? pendingAppsCount : undefined,
    },
    { id: "users", label: "Accounts" },
    { id: "orders", label: "Orders" },
    { id: "tickets", label: "Tickets" },
    { id: "settings", label: "Fee Settings" },
    { id: "audit", label: "Activity History" },
  ];

  const totalPages = (res?: { total: number; pageSize: number }) =>
    res ? Math.max(1, Math.ceil(res.total / (res.pageSize || 10))) : 1;

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-strong pb-6">
        <div className="space-y-2">
          <p className="eyebrow">Platform Governance</p>
          <h1 className="display-xl text-3xl text-content sm:text-4xl">
            Admin Moderation &amp; Audit Console
          </h1>
          <p className="text-sm text-content-muted">
            Approve event partners, manage accounts, review fraud flags, revoke
            tickets, configure resale fees, and inspect immutable audit logs.
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            void qc.invalidateQueries({ queryKey: queryKeys.admin.all })
          }
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh Data</span>
        </Button>
      </header>

      {/* KPI Overview Grid */}
      <section aria-label="Platform overview metrics">
        {overviewLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-24 rounded-md" />
            ))}
          </div>
        ) : overview ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            <div className="rounded-md border border-border bg-surface-elevated p-4">
              <p className="label-mono">Accounts</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-content tabular">
                {overview.users.total}
              </p>
              <p className="mt-0.5 text-xs text-content-muted">
                {overview.users.organizers} organizers ·{" "}
                {overview.users.suspended} suspended
              </p>
            </div>

            <div className="rounded-md border border-border bg-surface-elevated p-4">
              <p className="label-mono">Partner Requests</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-content tabular">
                {overview.applications.pending}
              </p>
              <p className="mt-0.5 text-xs text-content-muted">
                Waiting for review
              </p>
            </div>

            <div className="rounded-md border border-border bg-surface-elevated p-4">
              <p className="label-mono">Live Events</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-content tabular">
                {overview.events.published}
              </p>
              <p className="mt-0.5 text-xs text-content-muted">
                of {overview.events.total} total
              </p>
            </div>

            <div className="rounded-md border border-border bg-surface-elevated p-4">
              <p className="label-mono">Gross Sales</p>
              <p className="mt-1 font-display text-xl font-extrabold text-content tabular">
                {formatMoney(overview.orders.grossVolumeMinor, currency)}
              </p>
              <p className="mt-0.5 text-xs text-content-muted">
                {overview.orders.total} orders ({overview.orders.flagged}{" "}
                flagged)
              </p>
            </div>

            <div className="rounded-md border border-border bg-surface-elevated p-4">
              <p className="label-mono">Tickets</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-content tabular">
                {overview.tickets.issued + overview.tickets.checkedIn}
              </p>
              <p className="mt-0.5 text-xs text-content-muted">
                {overview.tickets.checkedIn} scanned ·{" "}
                {overview.tickets.revoked} revoked
              </p>
            </div>

            <div className="rounded-md border border-border bg-surface-elevated p-4">
              <p className="label-mono">Resale Market</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-content tabular">
                {overview.resale.active}
              </p>
              <p className="mt-0.5 text-xs text-content-muted">
                active · {overview.resale.sold} sold (
                {overview.commissionRatePercent}% fee)
              </p>
            </div>
          </div>
        ) : null}
      </section>

      {banner && (
        <div
          role={banner.tone === "error" ? "alert" : "status"}
          className={`rounded-md border border-l-4 border-border bg-surface-elevated px-4 py-3 text-sm font-medium ${
            banner.tone === "error"
              ? "border-l-red-500 text-red-600 dark:text-red-400"
              : "border-l-emerald-500 text-emerald-600 dark:text-emerald-400"
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex flex-wrap gap-2 border-b border-border-strong pb-3"
      >
        {tabs.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`focus-ring inline-flex items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-semibold uppercase tracking-label transition-colors ${
                selected
                  ? "border-ink bg-ink text-paper dark:border-accent-fill dark:bg-accent-fill dark:text-accent-ink"
                  : "border-border bg-surface-elevated text-content hover:border-content"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="rounded-sm bg-accent-fill px-1.5 py-0.5 font-mono text-[10px] font-bold text-accent-ink">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Partner Requests */}
      {activeTab === "applications" && (
        <section className="space-y-4 rounded-md border border-border bg-surface-elevated p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="label-mono">Organizer Onboarding</p>
              <h2 className="mt-1 font-display text-lg font-extrabold text-content">
                Organizer Partner Requests
              </h2>
              <p className="text-xs text-content-muted">
                Approve pending venues and event promoters to immediately grant
                them Organizer Studio &amp; Venue Builder access.
              </p>
            </div>
            <div className="w-48">
              <Select
                label="Status Filter"
                value={appStatus}
                onChange={(e) => {
                  setAppPage(1);
                  setAppStatus(e.target.value);
                }}
                options={[
                  { value: "ALL", label: "All Requests" },
                  { value: "PENDING", label: "Pending Review" },
                  { value: "APPROVED", label: "Approved" },
                  { value: "REJECTED", label: "Rejected" },
                ]}
              />
            </div>
          </div>

          {appsLoading ? (
            <Skeleton className="h-36 w-full rounded-md" />
          ) : appsError ? (
            <p className="py-6 text-center text-sm text-red-600 dark:text-red-400">
              Unable to load organizer applications.
            </p>
          ) : !appsData?.items.length ? (
            <p className="py-8 text-center text-sm text-content-muted">
              No partner applications match this filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-content/70 font-mono text-[11px] uppercase tracking-label text-content-muted">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Organization</th>
                    <th className="py-2.5 pr-4 font-medium">Applicant</th>
                    <th className="py-2.5 pr-4 font-medium">Venue Details</th>
                    <th className="py-2.5 pr-4 font-medium">Status</th>
                    <th className="py-2.5 pr-4 font-medium">Submitted</th>
                    <th className="py-2.5 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {appsData.items.map((app) => (
                    <tr
                      key={app.id}
                      className="transition-colors hover:bg-content/[0.03]"
                    >
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-content">
                          {app.organizationName}
                        </p>
                        <p className="font-mono text-[11px] text-content-muted">
                          {app.contactEmail}
                        </p>
                      </td>
                      <td className="py-3 pr-4">
                        {app.applicant ? (
                          <>
                            <p className="font-medium text-content">
                              {app.applicant.firstName} {app.applicant.lastName}
                            </p>
                            <p className="font-mono text-[11px] text-content-muted">
                              {app.applicant.email}
                            </p>
                          </>
                        ) : (
                          <span className="font-mono text-content-muted">
                            {shortRef(app.userId)}
                          </span>
                        )}
                      </td>
                      <td className="max-w-xs py-3 pr-4 text-content-muted">
                        <p className="line-clamp-2">
                          {app.venueDescription || "—"}
                        </p>
                        {app.rejectionReason && (
                          <p className="mt-1 text-[11px] text-red-600 dark:text-red-400">
                            Reason: {app.rejectionReason}
                          </p>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={statusBadgeVariant(app.status)}>
                          {app.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 font-mono text-content-muted tabular">
                        {formatLocalDateTime(app.createdAt)}
                      </td>
                      <td className="py-3">
                        {app.status === "PENDING" ? (
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              loading={approveOrganizerMutation.isPending}
                              onClick={() =>
                                approveOrganizerMutation.mutate({
                                  userId: app.userId,
                                  reason: `Approved partner request for ${app.organizationName}`,
                                })
                              }
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() =>
                                openConfirm({
                                  kind: "reject-organizer",
                                  targetId: app.userId,
                                  label: `${app.organizationName} (${app.applicant?.email ?? app.contactEmail})`,
                                  defaultReason: "",
                                  reasonRequired: true,
                                })
                              }
                            >
                              Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="font-mono text-[11px] text-content-muted">
                            Reviewed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <nav className="flex items-center justify-between border-t border-border-strong pt-4">
            <Button
              size="sm"
              variant="secondary"
              disabled={appPage <= 1}
              onClick={() => setAppPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="font-mono text-xs uppercase tracking-label text-content-muted tabular">
              Page {appPage} of {totalPages(appsData)}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={appPage >= totalPages(appsData)}
              onClick={() =>
                setAppPage((p) => Math.min(totalPages(appsData), p + 1))
              }
            >
              Next
            </Button>
          </nav>
        </section>
      )}

      {/* TAB 2: Accounts */}
      {activeTab === "users" && (
        <section className="space-y-4 rounded-md border border-border bg-surface-elevated p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="label-mono">Directory &amp; RBAC</p>
              <h2 className="mt-1 font-display text-lg font-extrabold text-content">
                Customer &amp; Partner Accounts
              </h2>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setUserPage(1);
                setUserQuery(userSearchInput);
              }}
              className="flex flex-wrap items-end gap-2"
            >
              <div className="w-56">
                <Input
                  label="Search name or email"
                  placeholder="e.g. ali@..."
                  value={userSearchInput}
                  onChange={(e) => setUserSearchInput(e.target.value)}
                />
              </div>
              <div className="w-44">
                <Select
                  label="Role"
                  value={userRole}
                  onChange={(e) => {
                    setUserPage(1);
                    setUserRole(e.target.value);
                  }}
                  options={[
                    { value: "ALL", label: "All Roles" },
                    { value: "CUSTOMER", label: "Customers" },
                    { value: "ORGANIZER", label: "Organizers" },
                    { value: "GATE_STAFF", label: "Gate Staff" },
                    { value: "ADMIN", label: "Admins" },
                  ]}
                />
              </div>
              <Button
                type="submit"
                size="sm"
                variant="secondary"
                className="h-11"
              >
                Search
              </Button>
            </form>
          </div>

          {usersLoading ? (
            <Skeleton className="h-36 w-full rounded-md" />
          ) : usersError ? (
            <p className="py-6 text-center text-sm text-red-600 dark:text-red-400">
              Unable to load user directory.
            </p>
          ) : !usersData?.items.length ? (
            <p className="py-8 text-center text-sm text-content-muted">
              No accounts match your search.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-content/70 font-mono text-[11px] uppercase tracking-label text-content-muted">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Name</th>
                    <th className="py-2.5 pr-4 font-medium">Email</th>
                    <th className="py-2.5 pr-4 font-medium">Role</th>
                    <th className="py-2.5 pr-4 font-medium">Status</th>
                    <th className="py-2.5 pr-4 font-medium">Joined</th>
                    <th className="py-2.5 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {usersData.items.map((u) => (
                    <tr
                      key={u.id}
                      className="transition-colors hover:bg-content/[0.03]"
                    >
                      <td className="py-3 pr-4 font-semibold text-content">
                        {u.firstName} {u.lastName}
                      </td>
                      <td className="py-3 pr-4 font-mono text-content-muted">
                        {u.email}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={statusBadgeVariant(u.role)}>
                          {u.role}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={u.isSuspended ? "danger" : "success"}>
                          {u.isSuspended ? "SUSPENDED" : "ACTIVE"}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 font-mono text-content-muted tabular">
                        {formatLocalDateTime(u.createdAt)}
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-2">
                          {u.role === "CUSTOMER" && !u.isSuspended && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                approveOrganizerMutation.mutate({
                                  userId: u.id,
                                  reason: `Promoted ${u.email} to Organizer from Accounts directory`,
                                })
                              }
                            >
                              Make Organizer
                            </Button>
                          )}
                          {u.role !== "ADMIN" && !u.isSuspended && (
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() =>
                                openConfirm({
                                  kind: "suspend-user",
                                  targetId: u.id,
                                  label: `${u.firstName} ${u.lastName} (${u.email})`,
                                  defaultReason:
                                    "Account suspended by admin review",
                                })
                              }
                            >
                              Suspend
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <nav className="flex items-center justify-between border-t border-border-strong pt-4">
            <Button
              size="sm"
              variant="secondary"
              disabled={userPage <= 1}
              onClick={() => setUserPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="font-mono text-xs uppercase tracking-label text-content-muted tabular">
              Page {userPage} of {totalPages(usersData)}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={userPage >= totalPages(usersData)}
              onClick={() =>
                setUserPage((p) => Math.min(totalPages(usersData), p + 1))
              }
            >
              Next
            </Button>
          </nav>
        </section>
      )}

      {/* TAB 3: Orders */}
      {activeTab === "orders" && (
        <section className="space-y-4 rounded-md border border-border bg-surface-elevated p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="label-mono">Fraud &amp; Payments</p>
              <h2 className="mt-1 font-display text-lg font-extrabold text-content">
                Customer Orders
              </h2>
              <p className="text-xs text-content-muted">
                Flagging an order immediately rotates all associated ticket QR
                keys so they cannot be scanned at gates.
              </p>
            </div>
            <div className="w-48">
              <Select
                label="Order Status"
                value={orderStatus}
                onChange={(e) => {
                  setOrderPage(1);
                  setOrderStatus(e.target.value);
                }}
                options={[
                  { value: "ALL", label: "All Orders" },
                  { value: "CONFIRMED", label: "Confirmed" },
                  { value: "PENDING", label: "Pending" },
                  { value: "FLAGGED", label: "Flagged" },
                ]}
              />
            </div>
          </div>

          {ordersLoading ? (
            <Skeleton className="h-36 w-full rounded-md" />
          ) : ordersError ? (
            <p className="py-6 text-center text-sm text-red-600 dark:text-red-400">
              Unable to load orders.
            </p>
          ) : !ordersData?.items.length ? (
            <p className="py-8 text-center text-sm text-content-muted">
              No orders found for this filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-content/70 font-mono text-[11px] uppercase tracking-label text-content-muted">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Order</th>
                    <th className="py-2.5 pr-4 font-medium">Customer</th>
                    <th className="py-2.5 pr-4 font-medium">Event</th>
                    <th className="py-2.5 pr-4 font-medium">Total</th>
                    <th className="py-2.5 pr-4 font-medium">Status</th>
                    <th className="py-2.5 pr-4 font-medium">Date</th>
                    <th className="py-2.5 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ordersData.items.map((o) => (
                    <tr
                      key={o.id}
                      className="transition-colors hover:bg-content/[0.03]"
                    >
                      <td className="py-3 pr-4 font-mono font-semibold text-content">
                        {shortRef(o.id)}
                      </td>
                      <td className="py-3 pr-4">
                        {o.buyer ? (
                          <>
                            <p className="font-medium text-content">
                              {o.buyer.firstName} {o.buyer.lastName}
                            </p>
                            <p className="font-mono text-[11px] text-content-muted">
                              {o.buyer.email}
                            </p>
                          </>
                        ) : (
                          <span className="font-mono text-content-muted">
                            {shortRef(o.userId)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-content">
                        {o.eventName || shortRef(o.eventId)}
                      </td>
                      <td className="py-3 pr-4 font-mono font-semibold text-content tabular">
                        {formatMoney(o.totalAmountMinor, o.currency)}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={statusBadgeVariant(o.status)}>
                          {o.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 font-mono text-content-muted tabular">
                        {formatLocalDateTime(o.createdAt)}
                      </td>
                      <td className="py-3">
                        {o.status !== "FLAGGED" ? (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() =>
                              openConfirm({
                                kind: "flag-order",
                                targetId: o.id,
                                label: `Order ${shortRef(o.id)}`,
                                defaultReason: "Flagged by admin fraud review",
                              })
                            }
                          >
                            Flag Order
                          </Button>
                        ) : (
                          <span className="font-mono text-[11px] text-content-muted">
                            Flagged
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <nav className="flex items-center justify-between border-t border-border-strong pt-4">
            <Button
              size="sm"
              variant="secondary"
              disabled={orderPage <= 1}
              onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="font-mono text-xs uppercase tracking-label text-content-muted tabular">
              Page {orderPage} of {totalPages(ordersData)}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={orderPage >= totalPages(ordersData)}
              onClick={() =>
                setOrderPage((p) => Math.min(totalPages(ordersData), p + 1))
              }
            >
              Next
            </Button>
          </nav>
        </section>
      )}

      {/* TAB 4: Tickets */}
      {activeTab === "tickets" && (
        <section className="space-y-4 rounded-md border border-border bg-surface-elevated p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="label-mono">Admission Passes</p>
              <h2 className="mt-1 font-display text-lg font-extrabold text-content">
                Issued Tickets
              </h2>
              <p className="text-xs text-content-muted">
                Revoking a ticket deactivates the QR pass and returns the seat
                to AVAILABLE in Postgres and Redis.
              </p>
            </div>
            <div className="w-48">
              <Select
                label="Ticket Status"
                value={ticketStatus}
                onChange={(e) => {
                  setTicketPage(1);
                  setTicketStatus(e.target.value);
                }}
                options={[
                  { value: "ALL", label: "All Tickets" },
                  { value: "ISSUED", label: "Issued" },
                  { value: "CHECKED_IN", label: "Checked In" },
                  { value: "REVOKED", label: "Revoked" },
                  { value: "VOID", label: "Void" },
                ]}
              />
            </div>
          </div>

          {ticketsLoading ? (
            <Skeleton className="h-36 w-full rounded-md" />
          ) : ticketsError ? (
            <p className="py-6 text-center text-sm text-red-600 dark:text-red-400">
              Unable to load tickets.
            </p>
          ) : !ticketsData?.items.length ? (
            <p className="py-8 text-center text-sm text-content-muted">
              No tickets match this filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-content/70 font-mono text-[11px] uppercase tracking-label text-content-muted">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Pass</th>
                    <th className="py-2.5 pr-4 font-medium">Event</th>
                    <th className="py-2.5 pr-4 font-medium">Seat</th>
                    <th className="py-2.5 pr-4 font-medium">Holder</th>
                    <th className="py-2.5 pr-4 font-medium">Face Value</th>
                    <th className="py-2.5 pr-4 font-medium">Status</th>
                    <th className="py-2.5 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ticketsData.items.map((t) => (
                    <tr
                      key={t.id}
                      className="transition-colors hover:bg-content/[0.03]"
                    >
                      <td className="py-3 pr-4 font-mono font-semibold text-content">
                        {shortRef(t.id)}
                      </td>
                      <td className="py-3 pr-4 text-content">
                        {t.eventName || shortRef(t.eventId)}
                      </td>
                      <td className="py-3 pr-4 font-mono text-content">
                        {t.seatCode || shortRef(t.eventSeatId)}
                      </td>
                      <td className="py-3 pr-4">
                        {t.owner ? (
                          <>
                            <p className="font-medium text-content">
                              {t.owner.firstName} {t.owner.lastName}
                            </p>
                            <p className="font-mono text-[11px] text-content-muted">
                              {t.owner.email}
                            </p>
                          </>
                        ) : (
                          <span className="font-mono text-content-muted">
                            {shortRef(t.ownerId)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-mono text-content tabular">
                        {formatMoney(t.faceValueMinor, currency)}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={statusBadgeVariant(t.status)}>
                          {t.status}
                        </Badge>
                      </td>
                      <td className="py-3">
                        {t.status !== "REVOKED" ? (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() =>
                              openConfirm({
                                kind: "revoke-ticket",
                                targetId: t.id,
                                label: `Ticket ${shortRef(t.id)} (${t.seatCode ?? "seat"})`,
                                defaultReason: "",
                                reasonRequired: true,
                              })
                            }
                          >
                            Revoke
                          </Button>
                        ) : (
                          <span className="font-mono text-[11px] text-content-muted">
                            Revoked
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <nav className="flex items-center justify-between border-t border-border-strong pt-4">
            <Button
              size="sm"
              variant="secondary"
              disabled={ticketPage <= 1}
              onClick={() => setTicketPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="font-mono text-xs uppercase tracking-label text-content-muted tabular">
              Page {ticketPage} of {totalPages(ticketsData)}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={ticketPage >= totalPages(ticketsData)}
              onClick={() =>
                setTicketPage((p) => Math.min(totalPages(ticketsData), p + 1))
              }
            >
              Next
            </Button>
          </nav>
        </section>
      )}

      {/* TAB 5: Fee Settings & Direct Ticket Revocation */}
      {activeTab === "settings" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="space-y-3 rounded-md border border-border bg-surface-elevated p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-extrabold text-content">
                Global Commission Rate (%)
              </h2>
              <Badge variant="neutral">Resale Fee</Badge>
            </div>
            <p className="text-xs text-content-muted">
              Percentage retained by UrTicketBuddy on fan-to-fan resale
              transactions (0% to 50%).
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commissionMutation.mutate();
              }}
              className="flex items-end gap-3"
            >
              <div className="flex-1">
                <Input
                  label="Commission % (0 - 50)"
                  type="number"
                  min={0}
                  max={50}
                  step="0.5"
                  unit="%"
                  value={commissionInput}
                  onChange={(e) => setCommissionInput(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                className="h-11"
                loading={commissionMutation.isPending}
              >
                Update Rate
              </Button>
            </form>
          </section>

          <section className="space-y-3 rounded-md border border-border bg-surface-elevated p-5">
            <h2 className="font-display text-base font-extrabold text-content">
              Revoke Ticket by ID
            </h2>
            <p className="text-xs text-content-muted">
              Directly revoke a ticket by UUID if you already have the reference
              from a chargeback or support case.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Ticket ID"
                placeholder="Ticket UUID"
                value={manualTicketId}
                onChange={(e) => setManualTicketId(e.target.value)}
                className="font-mono text-xs"
              />
              <Input
                label="Revocation Reason (required)"
                placeholder="Chargeback / fraud"
                value={manualTicketReason}
                onChange={(e) => setManualTicketReason(e.target.value)}
              />
            </div>
            <Button
              size="sm"
              variant="danger"
              disabled={!manualTicketId.trim() || !manualTicketReason.trim()}
              onClick={() =>
                openConfirm({
                  kind: "revoke-ticket",
                  targetId: manualTicketId.trim(),
                  label: manualTicketId.trim(),
                  defaultReason: manualTicketReason.trim(),
                  reasonRequired: true,
                })
              }
            >
              Revoke Ticket
            </Button>
          </section>
        </div>
      )}

      {/* TAB 6: Immutable Audit Log */}
      {activeTab === "audit" && (
        <section className="space-y-4 rounded-md border border-border bg-surface-elevated p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="label-mono">Immutable Ledger</p>
              <h2 className="mt-1 font-display text-lg font-extrabold text-content">
                Append-Only Audit Log
              </h2>
            </div>
            <div className="w-full max-w-xs">
              <Input
                label="Filter by action"
                placeholder="e.g. ORGANIZER_APPROVED"
                value={actionFilter}
                onChange={(e) => {
                  setAuditPage(1);
                  setActionFilter(e.target.value);
                }}
                className="font-mono text-xs"
              />
            </div>
          </div>

          {auditLoading ? (
            <Skeleton className="h-28 w-full rounded-md" />
          ) : !auditData?.items.length ? (
            <p className="py-6 text-center text-sm text-content-muted">
              No audit log entries match this filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-content/70 font-mono text-[11px] uppercase tracking-label text-content-muted">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Action</th>
                    <th className="py-2.5 pr-4 font-medium">Summary</th>
                    <th className="py-2.5 pr-4 font-medium">Target</th>
                    <th className="py-2.5 font-medium">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {auditData.items.map((entry) => (
                    <tr
                      key={entry.id}
                      className="transition-colors hover:bg-content/[0.03]"
                    >
                      <td className="py-2.5 pr-4">
                        <Badge variant="neutral">{entry.action}</Badge>
                      </td>
                      <td className="max-w-md py-2.5 pr-4 text-content-muted">
                        {entry.summary || entry.actorId}
                      </td>
                      <td className="py-2.5 pr-4 font-mono">
                        {entry.entityType}:{entry.entityId.slice(0, 8)}
                      </td>
                      <td className="py-2.5 font-mono text-content-muted tabular">
                        {formatLocalDateTime(String(entry.createdAt))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <nav className="flex items-center justify-between border-t border-border-strong pt-4">
            <Button
              size="sm"
              variant="secondary"
              disabled={auditPage <= 1}
              onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="font-mono text-xs uppercase tracking-label text-content-muted tabular">
              Page {auditPage} of {totalPages(auditData)}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={auditPage >= totalPages(auditData)}
              onClick={() =>
                setAuditPage((p) => Math.min(totalPages(auditData), p + 1))
              }
            >
              Next
            </Button>
          </nav>
        </section>
      )}

      {/* Confirmation Modal */}
      <Modal
        open={Boolean(pendingConfirm)}
        onClose={() => setPendingConfirm(null)}
        title="Confirm destructive admin action"
      >
        {pendingConfirm && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-content-muted">
              Are you sure you want to execute{" "}
              <strong className="text-content">{pendingConfirm.kind}</strong> on{" "}
              <code className="font-mono">{pendingConfirm.label}</code>?
            </p>
            <Input
              label={
                pendingConfirm.reasonRequired
                  ? "Reason (required)"
                  : "Reason / Internal Note"
              }
              placeholder="Provide a brief explanation for the audit log"
              value={confirmReason}
              onChange={(e) => setConfirmReason(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setPendingConfirm(null)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                variant="danger"
                disabled={
                  Boolean(pendingConfirm.reasonRequired) &&
                  !confirmReason.trim()
                }
                loading={executeConfirmedMutation.isPending}
                onClick={() =>
                  executeConfirmedMutation.mutate({
                    action: pendingConfirm,
                    reason: confirmReason,
                  })
                }
              >
                Confirm Action
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default AdminDashboardPage;
