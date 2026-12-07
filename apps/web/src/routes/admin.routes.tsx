import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { UserRole } from "@urticketbuddy/contracts";
import { AdminLayout } from "@/layouts/AdminLayout";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";

const AdminDashboardPage = lazy(
  () => import("@/features/admin/AdminDashboardPage"),
);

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
        element: <AdminDashboardPage />,
      },
    ],
  },
];
