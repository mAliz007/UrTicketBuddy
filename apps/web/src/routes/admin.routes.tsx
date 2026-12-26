import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { UserRole } from "@urticketbuddy/contracts";
import { PublicLayout } from "@/layouts/PublicLayout";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";

const AdminDashboardPage = lazy(
  () => import("@/features/admin/AdminDashboardPage"),
);

export const adminRoutes: RouteObject[] = [
  {
    path: "admin",
    element: (
      <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
        <PublicLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <AdminDashboardPage />,
      },
    ],
  },
];
