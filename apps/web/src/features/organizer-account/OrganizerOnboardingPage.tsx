import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  UserRole,
  type AuthResponse,
  type OrganizerApplicationResponse,
} from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { queryKeys } from "@/lib/query";
import { useAuthStore } from "@/stores/authStore";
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

const ONBOARDING_STEPS = [
  {
    step: "01",
    title: "Submit Partner Application",
    body: "Provide your organization or venue name, business contact email, and event summary below.",
  },
  {
    step: "02",
    title: "Admin Review & Approval",
    body: "A platform administrator verifies your application and upgrades your account to ORGANIZER.",
  },
  {
    step: "03",
    title: "Build Venues & Host Events",
    body: "Design seating maps, configure ticket tiers, publish events, and provision gate scanner staff.",
  },
] as const;

export function OrganizerOnboardingPage({
  initialState,
}: {
  initialState?: OrganizerApplicationState;
}) {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const setSession = useAuthStore((s) => s.setSession);
  const hasExplicitInitialState = initialState !== undefined;
  const isAlreadyOrganizer =
    !hasExplicitInitialState &&
    Boolean(
      user &&
      (user.role === UserRole.ORGANIZER || user.role === UserRole.ADMIN),
    );

  const [appState, setAppState] = useState<OrganizerApplicationState>(
    () =>
      initialState ?? {
        status: isAlreadyOrganizer ? "APPROVED" : "NONE",
      },
  );
  const [resubmitting, setResubmitting] = useState(false);
  const [organizationName, setOrganizationName] = useState("");
  const [contactEmail, setContactEmail] = useState(() => user?.email ?? "");
  const [venueDescription, setVenueDescription] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (user?.email && !contactEmail) {
      setContactEmail(user.email);
    }
  }, [user?.email, contactEmail]);

  const { data: existingApplication, refetch: refetchApplication } =
    useQuery<OrganizerApplicationResponse | null>({
      queryKey: queryKeys.organizer.myApplication(),
      queryFn: () =>
        api.get<OrganizerApplicationResponse | null>(
          API_ENDPOINTS.organizer.myApplication,
        ),
      enabled: !hasExplicitInitialState && !isAlreadyOrganizer,
      retry: false,
    });

  useEffect(() => {
    if (hasExplicitInitialState) return;
    if (isAlreadyOrganizer) {
      setAppState({ status: "APPROVED" });
      return;
    }
    if (existingApplication && !resubmitting) {
      setAppState({
        id: existingApplication.id,
        status: existingApplication.status as ApplicationStatus,
        rejectionReason: existingApplication.rejectionReason ?? undefined,
      });
    }
  }, [
    existingApplication,
    hasExplicitInitialState,
    isAlreadyOrganizer,
    resubmitting,
  ]);

  const refreshApprovalMutation = useMutation({
    mutationFn: async () => {
      const latest = await refetchApplication();
      try {
        const refreshed = await api.post<AuthResponse>(
          API_ENDPOINTS.auth.refresh,
          undefined,
          { skipAuthRefresh: true },
        );
        if (refreshed?.user && refreshed?.accessToken) {
          setSession(refreshed.user, refreshed.accessToken);
        }
      } catch {
        // Ignore refresh error if running without cookie session in tests
      }
      return latest.data;
    },
  });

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
          venueDescription: venueDescription.trim() || undefined,
        },
      );
    },
    onSuccess: (res) => {
      setErrorMsg(null);
      setResubmitting(false);
      setAppState({ id: res.id, status: res.status ?? "PENDING" });
      void qc.invalidateQueries({
        queryKey: queryKeys.organizer.myApplication(),
      });
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to submit application",
      );
    },
  });

  const handleCopyUserId = async () => {
    if (!user?.id || !navigator?.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(user.id);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Clipboard write unavailable
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-strong pb-6">
        <div className="space-y-2">
          <p className="eyebrow">Promoter &amp; Venue Studio</p>
          <h1 className="display-xl text-3xl text-content sm:text-4xl">
            Organizer Dashboard &amp; Onboarding
          </h1>
          <p className="text-sm text-content-muted">
            {appState.status === "APPROVED"
              ? "Manage your venues, published events, and turnstile gate-scanner staff."
              : "Apply for an Organizer account to unlock the parametric Venue Builder and event publishing tools."}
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
          className="space-y-4 rounded-md border border-l-4 border-border border-l-amber-500 bg-surface-elevated p-6"
        >
          <div>
            <p className="label-mono text-amber-600 dark:text-amber-400">
              Verification Pending
            </p>
            <h2 className="mt-1 font-display text-lg font-extrabold text-content">
              Application Under Review
            </h2>
            <p className="mt-1 text-sm text-content-muted">
              Your organizer application has been received and is awaiting
              administrator approval. Once approved, click{" "}
              <strong className="text-content">Check Approval Status</strong>{" "}
              below (or sign in again) to enter Organizer Studio.
            </p>
          </div>

          {user?.id && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-border bg-surface px-4 py-3 text-xs">
              <div className="space-y-0.5">
                <p className="label-mono">Applicant Account User ID</p>
                <p className="font-mono font-semibold text-content">
                  {user.id}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => void handleCopyUserId()}
              >
                {copiedId ? "Copied!" : "Copy User ID"}
              </Button>
            </div>
          )}

          <div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              loading={refreshApprovalMutation.isPending}
              onClick={() => refreshApprovalMutation.mutate()}
            >
              Check Approval Status
            </Button>
          </div>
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
            onClick={() => {
              setResubmitting(true);
              setAppState({ status: "NONE" });
            }}
          >
            Submit Updated Application
          </Button>
        </section>
      ) : appState.status === "APPROVED" ? (
        <div className="space-y-4">
          {!isAlreadyOrganizer &&
            (user?.role === UserRole.CUSTOMER ||
              user?.role === UserRole.ATTENDEE) && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-l-4 border-border border-l-emerald-500 bg-surface-elevated p-4 text-sm"
              >
                <span className="text-content">
                  Your Organizer application was approved! Refresh your session
                  to activate your new Organizer permissions.
                </span>
                <Button
                  size="sm"
                  loading={refreshApprovalMutation.isPending}
                  onClick={() => refreshApprovalMutation.mutate()}
                >
                  Activate Organizer Session
                </Button>
              </div>
            )}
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
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitMutation.mutate();
            }}
            className="overflow-hidden rounded-md border border-border-strong bg-surface-elevated"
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

          <aside className="self-start rounded-md border border-border bg-surface-elevated p-6">
            <p className="label-mono text-accent">How It Works</p>
            <h2 className="mt-1 font-display text-base font-extrabold text-content">
              Becoming an Approved Organizer
            </h2>
            <ol className="mt-4 space-y-4">
              {ONBOARDING_STEPS.map((item) => (
                <li key={item.step} className="flex gap-3">
                  <span className="mt-0.5 font-mono text-xs font-bold text-accent">
                    {item.step}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-content">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-content-muted">
                      {item.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      )}
    </div>
  );
}

export default OrganizerOnboardingPage;
