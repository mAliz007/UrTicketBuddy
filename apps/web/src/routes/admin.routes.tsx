import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { UserRole } from "@urticketbuddy/contracts";
import { AdminLayout } from "@/layouts/AdminLayout";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";

const ShellPlaceholderPage = lazy(() => import("@/pages/ShellPlaceholderPage"));

export const adminRoutes: RouteObject[] = [
  {
    path: "admin",
    element: (
      <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: (
          <ShellPlaceholderPage
            title="Admin Console"
            description="Admin moderation, commission, and audit logs arrive in UTB-16 web step."
            ticket="UTB-16"
          />
        ),
      },
    ],
  },
];
