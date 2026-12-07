import React from "react";
import { Link } from "react-router-dom";
import type { UserRole } from "@urticketbuddy/contracts";
import { useAuth } from "@/lib/auth";
import { Badge, buttonClasses } from "@/components/ui";

export interface ForbiddenPageProps {
  allowedRoles?: UserRole[];
}

export function ForbiddenPage({ allowedRoles }: ForbiddenPageProps) {
  const { user } = useAuth();

  return (
    <div className="ticket-lift mx-auto my-16 max-w-md">
      <section
        role="alert"
        className="ticket-notch-y overflow-hidden rounded-md border border-border-strong bg-surface-elevated"
        style={{ "--notch-y": "62%" } as React.CSSProperties}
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

        <div className="space-y-2 px-6 py-5">
          <p className="text-sm text-content-muted">
            {user
              ? `Your account role (${user.role}) does not have permission to view this page.`
              : "You do not have permission to view this page."}
          </p>
          {allowedRoles && allowedRoles.length > 0 && (
            <p className="font-mono text-xs text-content-muted">
              Required role: {allowedRoles.join(", ")}
            </p>
          )}
        </div>

        <div className="perforation-x mx-6" />
        <div className="px-6 py-5">
          <Link to="/" className={buttonClasses("secondary", "md", "w-full")}>
            Back to home
          </Link>
        </div>
      </section>
    </div>
  );
}

export default ForbiddenPage;
