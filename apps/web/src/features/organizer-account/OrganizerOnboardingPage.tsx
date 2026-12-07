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

const STUDIO_MODULES = [
  {
    num: "01",
    to: "/organizer/venues/new",
    title: "Venue Builder",
    desc: "Design parametric Konva seating layouts at 60 FPS.",
  },
  {
    num: "02",
    to: "/organizer/events",
    title: "Manage Events",
    desc: "Create, price, publish, and monitor live event drops.",
  },
  {
    num: "03",
    to: "/organizer/gate-staff",
    title: "Gate Staff",
    desc: "Provision and manage turnstile scanner credentials.",
  },
] as const;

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
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-strong pb-6">
        <div className="space-y-2">
          <p className="eyebrow">Promoter &amp; Venue Studio</p>
          <h1 className="display-xl text-3xl text-content sm:text-4xl">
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
                : appState.status === "PENDING"
                  ? "warning"
                  : "neutral"
          }
        >
          Status: {appState.status}
        </Badge>
      </header>

      {appState.status === "PENDING" ? (
        <section
          role="status"
          className="rounded-md border border-l-4 border-border border-l-amber-500 bg-surface-elevated p-6"
        >
          <p className="label-mono text-amber-600 dark:text-amber-400">
            Verification Pending
          </p>
          <h2 className="mt-1 font-display text-lg font-extrabold text-content">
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
          className="space-y-3 rounded-md border border-l-4 border-border border-l-red-500 bg-surface-elevated p-6"
        >
          <h2 className="font-display text-lg font-extrabold text-red-600 dark:text-red-400">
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
        <section className="grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-3">
          {STUDIO_MODULES.map((mod) => (
            <Link
              key={mod.to}
              to={mod.to}
              className="focus-ring group bg-surface-elevated p-6 transition-colors hover:bg-surface-muted/60"
            >
              <span className="font-mono text-xs font-bold text-accent">
                {mod.num}
              </span>
              <h2 className="mt-3 font-display text-base font-extrabold text-content group-hover:text-accent">
                {mod.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-content-muted">
                {mod.desc}
              </p>
            </Link>
          ))}
        </section>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitMutation.mutate();
          }}
          className="max-w-xl overflow-hidden rounded-md border border-border-strong bg-surface-elevated"
        >
          <div className="bg-ink px-6 py-4 text-paper">
            <p className="font-mono text-[11px] uppercase tracking-label text-brand-400">
              Partner Application
            </p>
            <h2 className="heading-xl mt-1 text-xl text-paper">
              Become an Organizer
            </h2>
          </div>

          <div className="space-y-4 p-6">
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
              <p
                role="alert"
                className="rounded border border-l-4 border-border border-l-red-500 bg-red-500/10 p-3 text-xs font-medium text-red-600 dark:text-red-400"
              >
                {errorMsg}
              </p>
            )}
            <Button type="submit" loading={submitMutation.isPending}>
              Submit Organizer Application
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

export default OrganizerOnboardingPage;
