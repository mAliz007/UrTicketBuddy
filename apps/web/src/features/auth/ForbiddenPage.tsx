import React from "react";
import { Link } from "react-router-dom";
import { UserRole } from "@urticketbuddy/contracts";
import { useAuth } from "@/lib/auth";
import { Badge, buttonClasses } from "@/components/ui";

export interface ForbiddenPageProps {
  allowedRoles?: UserRole[];
}

const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.CUSTOMER]: "Customer",
  [UserRole.ATTENDEE]: "Customer",
  [UserRole.ORGANIZER]: "Organizer",
  [UserRole.GATE_STAFF]: "Gate Staff",
  [UserRole.ADMIN]: "Administrator",
};

function formatRoleLabel(role: string): string {
  return ROLE_LABELS[role as UserRole] ?? role;
}

export function ForbiddenPage({ allowedRoles }: ForbiddenPageProps) {
  const { user } = useAuth();

  const requiresOrganizer = Boolean(allowedRoles?.includes(UserRole.ORGANIZER));
  const requiresGateStaff = Boolean(
    allowedRoles?.includes(UserRole.GATE_STAFF) && !requiresOrganizer,
  );
  const requiresAdminOnly = Boolean(
    allowedRoles &&
    allowedRoles.length === 1 &&
    allowedRoles[0] === UserRole.ADMIN,
  );
  const canApplyForOrganizer =
    requiresOrganizer &&
    (user?.role === UserRole.CUSTOMER || user?.role === UserRole.ATTENDEE);

  return (
    <div className="ticket-lift mx-auto my-16 max-w-lg">
      <section
        role="alert"
        className="ticket-notch-y overflow-hidden rounded-md border border-border-strong bg-surface-elevated"
        style={{ "--notch-y": "68%" } as React.CSSProperties}
      >
        <div className="bg-ink px-6 py-4 text-paper">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold uppercase tracking-label text-red-400">
              403 Forbidden
            </span>
            <Badge variant="danger">Restricted</Badge>
          </div>
          <h1 className="heading-xl mt-2 text-2xl text-paper">Access denied</h1>
        </div>

        <div className="space-y-3 px-6 py-5">
          <p className="text-sm leading-relaxed text-content">
            {canApplyForOrganizer
              ? "Organizer Studio tools (Venue Builder, Event Management, and Gate Staff) require an approved Organizer account."
              : requiresAdminOnly
                ? "This moderation and governance console is restricted to platform Administrators."
                : requiresGateStaff
                  ? "Turnstile QR scanning requires a Gate Staff, Organizer, or Administrator account."
                  : user
                    ? `Your current account (${formatRoleLabel(user.role)}) does not have access to this area.`
                    : "You do not have permission to view this page."}
          </p>

          {canApplyForOrganizer && (
            <div className="rounded border border-border bg-surface p-3.5 text-xs leading-relaxed text-content-muted">
              <p className="font-semibold text-content">
                How to become an Organizer:
              </p>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                <li>
                  Submit your organization details on the Organizer Application
                  page.
                </li>
                <li>
                  A platform administrator reviews and approves your account.
                </li>
                <li>
                  Once approved, Venue Builder, Event creation, and Gate Staff
                  provisioning unlock automatically.
                </li>
              </ol>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 font-mono text-xs text-content-muted">
            {user && <span>Current role: {formatRoleLabel(user.role)}</span>}
            {allowedRoles && allowedRoles.length > 0 && (
              <span>
                Required:{" "}
                {allowedRoles.map((role) => formatRoleLabel(role)).join(" or ")}
              </span>
            )}
          </div>
        </div>

        <div className="perforation-x mx-6" />
        <div className="flex flex-col gap-2.5 px-6 py-5 sm:flex-row">
          {canApplyForOrganizer && (
            <Link
              to="/organizer"
              className={buttonClasses("primary", "md", "flex-1")}
            >
              Apply as an Organizer
            </Link>
          )}
          <Link
            to="/"
            className={buttonClasses(
              canApplyForOrganizer ? "secondary" : "primary",
              "md",
              "flex-1",
            )}
          >
            Back to home
          </Link>
        </div>
      </section>
    </div>
  );
}

export default ForbiddenPage;
