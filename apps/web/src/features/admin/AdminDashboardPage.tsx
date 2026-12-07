import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  UpdateCommissionRateSchema,
  type CommissionSettingsResponse,
  type PaginatedAuditLogs,
} from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { formatLocalDateTime } from "@/lib/format";
import { queryKeys } from "@/lib/query";
import { Badge, Button, Input, Modal, Skeleton } from "@/components/ui";

type ConfirmAction =
  | { kind: "revoke-ticket"; targetId: string; reason: string }
  | { kind: "suspend-user"; targetId: string; reason: string }
  | { kind: "reject-organizer"; targetId: string; reason: string }
  | { kind: "flag-order"; targetId: string; reason: string };

export function AdminDashboardPage() {
  const qc = useQueryClient();
  const [commissionInput, setCommissionInput] = useState("10");
  const [orderId, setOrderId] = useState("");
  const [ticketId, setTicketId] = useState("");
  const [ticketReason, setTicketReason] = useState("");
  const [userId, setUserId] = useState("");
  const [organizerId, setOrganizerId] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pendingConfirm, setPendingConfirm] = useState<ConfirmAction | null>(
    null,
  );
  const [banner, setBanner] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);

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

  const { data: auditData, isLoading: auditLoading } =
    useQuery<PaginatedAuditLogs>({
      queryKey: queryKeys.admin.auditLogs({ action: actionFilter, page }),
      queryFn: () => {
        const qs = new URLSearchParams({
          page: String(page),
          pageSize: "10",
        });
        if (actionFilter.trim()) qs.set("action", actionFilter.trim());
        return api.get<PaginatedAuditLogs>(
          `${API_ENDPOINTS.admin.auditLogs}?${qs.toString()}`,
        );
      },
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
      void qc.invalidateQueries({ queryKey: queryKeys.admin.commission() });
    },
    onError: (err) => {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Invalid commission rate",
      });
    },
  });

  const approveOrganizerMutation = useMutation({
    mutationFn: (id: string) =>
      api.patch(API_ENDPOINTS.admin.approveOrganizer(id)),
    onSuccess: () => {
      setBanner({ tone: "ok", text: "Organizer approved." });
      setOrganizerId("");
      void qc.invalidateQueries({ queryKey: queryKeys.admin.all });
    },
  });

  const executeConfirmedMutation = useMutation({
    mutationFn: async (action: ConfirmAction) => {
      if (action.kind === "flag-order") {
        return api.patch(API_ENDPOINTS.admin.flagOrder(action.targetId), {
          reason: action.reason || undefined,
        });
      }
      if (action.kind === "revoke-ticket") {
        return api.delete(API_ENDPOINTS.admin.revokeTicket(action.targetId), {
          body: { reason: action.reason },
        });
      }
      if (action.kind === "suspend-user") {
        return api.patch(API_ENDPOINTS.admin.suspendUser(action.targetId), {
          reason: action.reason || undefined,
        });
      }
      return api.patch(API_ENDPOINTS.admin.rejectOrganizer(action.targetId), {
        reason: action.reason || undefined,
      });
    },
    onSuccess: (_res, action) => {
      setPendingConfirm(null);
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

  const logs = auditData?.items ?? [];
  const totalPages = auditData
    ? Math.max(1, Math.ceil(auditData.total / (auditData.pageSize || 10)))
    : 1;

  return (
    <div className="space-y-8">
      <header className="space-y-2 border-b border-border-strong pb-6">
        <p className="eyebrow">Platform Governance</p>
        <h1 className="display-xl text-3xl text-content sm:text-4xl">
          Admin Moderation &amp; Audit Console
        </h1>
        <p className="text-sm text-content-muted">
          Manage platform commission, fraud mitigation, organizer approvals, and
          immutable audit logs.
        </p>
      </header>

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

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Global Commission */}
        <section className="space-y-3 rounded-md border border-border bg-surface-elevated p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-extrabold text-content">
              Global Commission Rate (%)
            </h2>
            <Badge variant="neutral">Resale Fee</Badge>
          </div>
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

        {/* Organizer Approvals */}
        <section className="space-y-3 rounded-md border border-border bg-surface-elevated p-5">
          <h2 className="font-display text-base font-extrabold text-content">
            Organizer Approval / Rejection
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Organizer User ID"
              placeholder="UUID"
              value={organizerId}
              onChange={(e) => setOrganizerId(e.target.value)}
              className="font-mono text-xs"
            />
            <Input
              label="Rejection Reason"
              placeholder="Required if rejecting"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={!organizerId.trim()}
              onClick={() =>
                approveOrganizerMutation.mutate(organizerId.trim())
              }
            >
              Approve Organizer
            </Button>
            <Button
              size="sm"
              variant="danger"
              disabled={!organizerId.trim() || !rejectReason.trim()}
              onClick={() =>
                setPendingConfirm({
                  kind: "reject-organizer",
                  targetId: organizerId.trim(),
                  reason: rejectReason.trim(),
                })
              }
            >
              Reject Organizer
            </Button>
          </div>
        </section>

        {/* Flag Order & Suspend User */}
        <section className="space-y-3 rounded-md border border-border bg-surface-elevated p-5">
          <h2 className="font-display text-base font-extrabold text-content">
            Fraud Controls (Flag Order / Suspend User)
          </h2>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Input
                label="Order ID to Flag"
                placeholder="Order UUID"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
            <Button
              size="sm"
              variant="danger"
              className="h-11"
              disabled={!orderId.trim()}
              onClick={() =>
                setPendingConfirm({
                  kind: "flag-order",
                  targetId: orderId.trim(),
                  reason: "Flagged by admin fraud review",
                })
              }
            >
              Flag Order
            </Button>
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Input
                label="User ID to Suspend"
                placeholder="User UUID"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
            <Button
              size="sm"
              variant="danger"
              className="h-11"
              disabled={!userId.trim()}
              onClick={() =>
                setPendingConfirm({
                  kind: "suspend-user",
                  targetId: userId.trim(),
                  reason: "Account suspended by admin",
                })
              }
            >
              Suspend User
            </Button>
          </div>
        </section>

        {/* Revoke Ticket */}
        <section className="space-y-3 rounded-md border border-border bg-surface-elevated p-5">
          <h2 className="font-display text-base font-extrabold text-content">
            Revoke Ticket
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Ticket ID"
              placeholder="Ticket UUID"
              value={ticketId}
              onChange={(e) => setTicketId(e.target.value)}
              className="font-mono text-xs"
            />
            <Input
              label="Revocation Reason (required)"
              placeholder="Chargeback / fraud"
              value={ticketReason}
              onChange={(e) => setTicketReason(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            variant="danger"
            disabled={!ticketId.trim() || !ticketReason.trim()}
            onClick={() =>
              setPendingConfirm({
                kind: "revoke-ticket",
                targetId: ticketId.trim(),
                reason: ticketReason.trim(),
              })
            }
          >
            Revoke Ticket
          </Button>
        </section>
      </div>

      {/* Immutable Audit Log */}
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
              placeholder="e.g. REVOKE_TICKET"
              value={actionFilter}
              onChange={(e) => {
                setPage(1);
                setActionFilter(e.target.value);
              }}
              className="font-mono text-xs"
            />
          </div>
        </div>

        {auditLoading ? (
          <Skeleton className="h-28 w-full rounded-md" />
        ) : logs.length === 0 ? (
          <p className="py-6 text-center text-sm text-content-muted">
            No audit log entries match this filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-content/70 font-mono text-[11px] uppercase tracking-label text-content-muted">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Action</th>
                  <th className="py-2.5 pr-4 font-medium">Actor</th>
                  <th className="py-2.5 pr-4 font-medium">Target</th>
                  <th className="py-2.5 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((entry) => (
                  <tr
                    key={entry.id}
                    className="transition-colors hover:bg-content/[0.03]"
                  >
                    <td className="py-2.5 pr-4">
                      <Badge variant="neutral">{entry.action}</Badge>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{entry.actorId}</td>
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
      </section>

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
              <code className="font-mono">{pendingConfirm.targetId}</code>?
              Reason: <em>{pendingConfirm.reason}</em>
            </p>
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
                loading={executeConfirmedMutation.isPending}
                onClick={() => executeConfirmedMutation.mutate(pendingConfirm)}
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
