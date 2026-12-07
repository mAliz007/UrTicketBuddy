import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { UserRole } from "@urticketbuddy/contracts";
import { GateLayout } from "@/layouts/GateLayout";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";

const GateScannerPage = lazy(() => import("@/features/gate/GateScannerPage"));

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
        element: <GateScannerPage />,
      },
    ],
  },
];
