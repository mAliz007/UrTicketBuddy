import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { queryKeys } from "@/lib/query";
import { Badge, Button, Input, Skeleton } from "@/components/ui";

export interface GateStaffMember {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive?: boolean;
}

export function GateStaffPage() {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [disabledIds, setDisabledIds] = useState<Set<string>>(() => new Set());

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.organizer.gateStaff(),
    queryFn: () =>
      api.get<{ items: GateStaffMember[] }>(API_ENDPOINTS.organizer.gateStaff),
  });

  const toggleStaffMutation = useMutation({
    mutationFn: ({
      staffId,
      isActive,
    }: {
      staffId: string;
      isActive: boolean;
    }) =>
      api.patch<GateStaffMember>(
        API_ENDPOINTS.organizer.gateStaffMember(staffId),
        { isActive },
      ),
    onSuccess: (updated, vars) => {
      setErrorMsg(null);
      setDisabledIds((prev) => {
        const next = new Set(prev);
        if (updated.isActive === false || !vars.isActive) {
          next.add(vars.staffId);
        } else {
          next.delete(vars.staffId);
        }
        return next;
      });
      void qc.invalidateQueries({ queryKey: queryKeys.organizer.gateStaff() });
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to update gate staff status",
      );
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!email.trim() || !firstName.trim() || password.length < 8) {
        throw new Error(
          "Valid email, first name, and 8+ character password are required",
        );
      }
      return api.post<GateStaffMember>(API_ENDPOINTS.organizer.gateStaff, {
        email: email.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim() || "Scanner",
        password,
      });
    },
    onSuccess: () => {
      setErrorMsg(null);
      setEmail("");
      setFirstName("");
      setLastName("");
      setPassword("");
      void qc.invalidateQueries({ queryKey: queryKeys.organizer.gateStaff() });
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to create gate staff",
      );
    },
  });

  const staff = data?.items ?? [];

  return (
    <div className="space-y-8">
      <header className="space-y-2 border-b border-border-strong pb-6">
        <p className="eyebrow">Turnstile Credentials</p>
        <h1 className="display-xl text-3xl text-content sm:text-4xl">
          Gate Staff Management
        </h1>
        <p className="text-sm text-content-muted">
          Provision and manage turnstile scanner accounts scoped to your
          organizer tenant.
        </p>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate();
        }}
        className="grid gap-4 rounded-md border border-border bg-surface-elevated p-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Input
          label="Scanner Email"
          type="email"
          placeholder="gate1@arena.pk"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="First Name"
          placeholder="Ali"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
        />
        <Input
          label="Last Name"
          placeholder="Gate"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
        />
        <Input
          label="Temporary Password"
          type="password"
          placeholder="Min 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-3 sm:col-span-2 lg:col-span-4">
          {errorMsg ? (
            <p
              role="alert"
              className="text-xs font-medium text-red-600 dark:text-red-400"
            >
              {errorMsg}
            </p>
          ) : (
            <span className="font-mono text-xs text-content-muted">
              Role is locked to <code>GATE_STAFF</code> for your tenant.
            </span>
          )}
          <Button type="submit" loading={createMutation.isPending}>
            Add Gate Staff
          </Button>
        </div>
      </form>

      {isLoading ? (
        <Skeleton className="h-28 w-full rounded-md" />
      ) : isError ? (
        <div
          role="alert"
          className="rounded-md border border-l-4 border-border border-l-red-500 bg-surface-elevated p-5 text-sm text-red-600 dark:text-red-400"
        >
          <p className="font-medium">Could not load gate staff accounts.</p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3"
            onClick={() => void refetch()}
          >
            Retry
          </Button>
        </div>
      ) : staff.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-surface-elevated p-10 text-center text-sm text-content-muted">
          No gate-staff scanner accounts provisioned yet.
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-surface-elevated">
          {staff.map((member) => {
            const isDisabled =
              disabledIds.has(member.id) || member.isActive === false;
            return (
              <li
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-content">
                    {member.firstName} {member.lastName}
                  </p>
                  <p className="font-mono text-xs text-content-muted">
                    {member.email}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={isDisabled ? "danger" : "success"}>
                    {isDisabled ? "Disabled" : "Active"}
                  </Badge>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={
                      toggleStaffMutation.isPending &&
                      toggleStaffMutation.variables?.staffId === member.id
                    }
                    onClick={() =>
                      toggleStaffMutation.mutate({
                        staffId: member.id,
                        isActive: isDisabled,
                      })
                    }
                  >
                    {isDisabled ? "Enable" : "Disable"}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default GateStaffPage;
