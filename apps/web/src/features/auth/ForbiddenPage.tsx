import React from "react";
import { Link } from "react-router-dom";
import type { UserRole } from "@urticketbuddy/contracts";
import { useAuth } from "@/lib/auth";

export interface ForbiddenPageProps {
  allowedRoles?: UserRole[];
}

export function ForbiddenPage({ allowedRoles }: ForbiddenPageProps) {
  const { user } = useAuth();

  return (
    <section
      role="alert"
      className="mx-auto my-16 max-w-md rounded-2xl border border-red-500/40 bg-surface-elevated p-8 text-center"
    >
      <p className="text-sm font-semibold uppercase tracking-wider text-red-500">
        403 Forbidden
      </p>
      <h1 className="mt-2 text-2xl font-bold text-content">Access denied</h1>
      <p className="mt-2 text-sm text-content-muted">
        {user
          ? `Your account role (${user.role}) does not have permission to view this page.`
          : "You do not have permission to view this page."}
      </p>
      {allowedRoles && allowedRoles.length > 0 && (
        <p className="mt-2 text-xs text-content-muted">
          Required role: {allowedRoles.join(", ")}
        </p>
      )}
      <Link
        to="/"
        className="focus-ring mt-6 inline-flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
      >
        Back to home
      </Link>
    </section>
  );
}

export default ForbiddenPage;
