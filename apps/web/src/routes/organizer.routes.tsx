import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { UserRole } from "@urticketbuddy/contracts";
import { OrganizerLayout } from "@/layouts/OrganizerLayout";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";

const ShellPlaceholderPage = lazy(() => import("@/pages/ShellPlaceholderPage"));

export const organizerRoutes: RouteObject[] = [
  {
    path: "organizer",
    element: (
      <ProtectedRoute allowedRoles={[UserRole.ORGANIZER, UserRole.ADMIN]}>
        <OrganizerLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: (
          <ShellPlaceholderPage
            title="Organizer Dashboard"
            description="Organizer onboarding and analytics arrive in UTB-26 and UTB-16."
            ticket="UTB-26"
          />
        ),
      },
      {
        path: "venues/new",
        element: (
          <ShellPlaceholderPage
            title="Venue Builder"
            description="Konva parametric venue builder arrives in UTB-10."
            ticket="UTB-10"
          />
        ),
      },
      {
        path: "events",
        element: (
          <ShellPlaceholderPage
            title="Organizer Events"
            description="Event management arrives in UTB-24."
            ticket="UTB-24"
          />
        ),
      },
      {
        path: "gate-staff",
        element: (
          <ShellPlaceholderPage
            title="Gate Staff"
            description="Gate staff management arrives in UTB-26."
            ticket="UTB-26"
          />
        ),
      },
    ],
  },
];
