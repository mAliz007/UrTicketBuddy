import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { UserRole } from "@urticketbuddy/contracts";
import { GateLayout } from "@/layouts/GateLayout";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";

const ShellPlaceholderPage = lazy(() => import("@/pages/ShellPlaceholderPage"));

export const gateRoutes: RouteObject[] = [
  {
    path: "gate",
    element: (
      <ProtectedRoute
        allowedRoles={[UserRole.GATE_STAFF, UserRole.ORGANIZER, UserRole.ADMIN]}
      >
        <GateLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: (
          <ShellPlaceholderPage
            title="Gate Scanner"
            description="Mobile QR scanner arrives in UTB-14 web step."
            ticket="UTB-14"
          />
        ),
      },
    ],
  },
];
