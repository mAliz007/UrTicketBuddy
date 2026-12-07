import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { UserRole } from "@urticketbuddy/contracts";
import { Spinner } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ForbiddenPage } from "./ForbiddenPage";

export interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children?: React.ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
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
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !hasRole(...allowedRoles)) {
    return <ForbiddenPage allowedRoles={allowedRoles} />;
  }

  return children ? <>{children}</> : <Outlet />;
}
