import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { Badge, Button, Input } from "@/components/ui";

export type ApplicationStatus = "NONE" | "PENDING" | "APPROVED" | "REJECTED";

export interface OrganizerApplicationState {
  id?: string;
  status: ApplicationStatus;
  rejectionReason?: string;
}

export function OrganizerOnboardingPage({
  initialState = { status: "NONE" },
}: {
  initialState?: OrganizerApplicationState;
}) {
  const [appState, setAppState] =
    useState<OrganizerApplicationState>(initialState);
  const [organizationName, setOrganizationName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [venueDescription, setVenueDescription] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!organizationName.trim() || !contactEmail.trim()) {
        throw new Error("Organization name and contact email are required");
      }
      return api.post<{ id: string; status: ApplicationStatus }>(
        API_ENDPOINTS.organizer.applications,
        {
          organizationName: organizationName.trim(),
          contactEmail: contactEmail.trim(),
          venueDescription: venueDescription.trim(),
        },
      );
    },
    onSuccess: (res) => {
      setErrorMsg(null);
      setAppState({ id: res.id, status: res.status ?? "PENDING" });
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to submit application",
      );
    },
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-content">
            Organizer Dashboard &amp; Onboarding
          </h1>
          <p className="text-sm text-content-muted">
            Manage your organizer approval status, venues, events, and scanner
            staff.
          </p>
        </div>
        <Badge
          variant={
            appState.status === "APPROVED"
              ? "success"
              : appState.status === "REJECTED"
                ? "danger"
                : "neutral"
          }
        >
          Status: {appState.status}
        </Badge>
      </header>

      {appState.status === "PENDING" ? (
        <section
          role="status"
          className="rounded-2xl border border-amber-500/40 bg-surface-elevated p-6"
        >
          <h2 className="text-lg font-semibold text-content">
            Application Under Review
          </h2>
          <p className="mt-1 text-sm text-content-muted">
            Your organizer application is pending admin approval. You will
            unlock publishing and payouts once approved.
          </p>
        </section>
      ) : appState.status === "REJECTED" ? (
        <section
          role="alert"
          className="space-y-3 rounded-2xl border border-red-500/40 bg-surface-elevated p-6"
        >
          <h2 className="text-lg font-semibold text-red-500">
            Application Rejected
          </h2>
          <p className="text-sm text-content-muted">
            Reason:{" "}
            {appState.rejectionReason ??
              "Additional business verification required."}
          </p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setAppState({ status: "NONE" })}
          >
            Submit Updated Application
          </Button>
        </section>
      ) : appState.status === "APPROVED" ? (
        <section className="grid gap-4 sm:grid-cols-3">
          <Link
            to="/organizer/venues/new"
            className="focus-ring rounded-2xl border border-border bg-surface-elevated p-5 hover:border-brand-500"
          >
            <h2 className="font-semibold text-content">Venue Builder</h2>
            <p className="mt-1 text-xs text-content-muted">
              Design parametric Konva seating layouts.
            </p>
          </Link>
          <Link
            to="/organizer/events"
            className="focus-ring rounded-2xl border border-border bg-surface-elevated p-5 hover:border-brand-500"
          >
            <h2 className="font-semibold text-content">Manage Events</h2>
            <p className="mt-1 text-xs text-content-muted">
              Create, price, publish, and monitor events.
            </p>
          </Link>
          <Link
            to="/organizer/gate-staff"
            className="focus-ring rounded-2xl border border-border bg-surface-elevated p-5 hover:border-brand-500"
          >
            <h2 className="font-semibold text-content">Gate Staff</h2>
            <p className="mt-1 text-xs text-content-muted">
              Provision and manage turnstile scanner accounts.
            </p>
          </Link>
        </section>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitMutation.mutate();
          }}
          className="max-w-xl space-y-4 rounded-2xl border border-border bg-surface-elevated p-6"
        >
          <h2 className="text-lg font-semibold text-content">
            Become an Organizer
          </h2>
          <Input
            label="Organization / Venue Name"
            placeholder="Lahore Arena Group"
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
          />
          <Input
            label="Business Email"
            type="email"
            placeholder="ops@lahorearena.pk"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
          />
          <Input
            label="Venue & Event Summary"
            placeholder="Indoor arena hosting concerts and sports (5,000 capacity)"
            value={venueDescription}
            onChange={(e) => setVenueDescription(e.target.value)}
          />
          {errorMsg && (
            <p role="alert" className="text-xs text-red-500">
              {errorMsg}
            </p>
          )}
          <Button type="submit" loading={submitMutation.isPending}>
            Submit Organizer Application
          </Button>
        </form>
      )}
    </div>
  );
}

export default OrganizerOnboardingPage;
