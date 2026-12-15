import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { UserRole } from "@urticketbuddy/contracts";
import { Spinner } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { ForbiddenPage } from "./ForbiddenPage";

export interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  /**
   * When true, unauthenticated and unauthorized visitors see the standard 404 NotFoundPage
   * instead of a /login redirect or 403 Forbidden screen, hiding the route's existence.
   */
  stealth?: boolean;
  children?: React.ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  stealth = false,
  children,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, hasRole } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Spinner size="lg" label="Checking session" />
      </div>
    );
  }

  if (!isAuthenticated) {
    if (stealth) {
      return <NotFoundPage />;
    }
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !hasRole(...allowedRoles)) {
    if (stealth) {
      return <NotFoundPage />;
    }
    return <ForbiddenPage allowedRoles={allowedRoles} />;
  }

  return children ? <>{children}</> : <Outlet />;
}
