import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { UserRole } from "@urticketbuddy/contracts";
import { OrganizerLayout } from "@/layouts/OrganizerLayout";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";

const VenueBuilderPage = lazy(
  () => import("@/features/organizer-builder/VenueBuilderPage"),
);
const OrganizerEventsPage = lazy(
  () => import("@/features/organizer-events/OrganizerEventsPage"),
);
const OrganizerOnboardingPage = lazy(
  () => import("@/features/organizer-account/OrganizerOnboardingPage"),
);
const GateStaffPage = lazy(
  () => import("@/features/organizer-account/GateStaffPage"),
);
const OrganizerAnalyticsPage = lazy(
  () => import("@/features/admin/OrganizerAnalyticsPage"),
);

export const organizerRoutes: RouteObject[] = [
  {
    path: "organizer",
    element: (
      <ProtectedRoute
        allowedRoles={[
          UserRole.CUSTOMER,
          UserRole.ATTENDEE,
          UserRole.ORGANIZER,
          UserRole.ADMIN,
        ]}
      >
        <OrganizerLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <OrganizerOnboardingPage />,
      },
      {
        element: (
          <ProtectedRoute allowedRoles={[UserRole.ORGANIZER, UserRole.ADMIN]} />
        ),
        children: [
          {
            path: "venues/new",
            element: <VenueBuilderPage />,
          },
          {
            path: "events",
            element: <OrganizerEventsPage />,
          },
          {
            path: "gate-staff",
            element: <GateStaffPage />,
          },
          {
            path: "analytics/:eventId",
            element: <OrganizerAnalyticsPage />,
          },
        ],
      },
    ],
  },
];
