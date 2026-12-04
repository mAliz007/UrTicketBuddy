import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { PublicLayout } from "@/layouts/PublicLayout";

const ShellPlaceholderPage = lazy(() => import("@/pages/ShellPlaceholderPage"));

export const publicRoutes: RouteObject[] = [
  {
    element: <PublicLayout />,
    children: [
      {
        index: true,
        element: (
          <ShellPlaceholderPage
            title="UrTicketBuddy"
            description="Public home shell ready. Marketing and 3D hero arrive in UTB-6."
            ticket="UTB-4"
          />
        ),
      },
      {
        path: "events",
        element: (
          <ShellPlaceholderPage
            title="Browse Events"
            description="Public events listing arrives in UTB-27."
            ticket="UTB-27"
          />
        ),
      },
      {
        path: "login",
        element: (
          <ShellPlaceholderPage
            title="Sign In"
            description="Authentication screens arrive in UTB-3 web step."
            ticket="UTB-3"
          />
        ),
      },
      {
        path: "register",
        element: (
          <ShellPlaceholderPage
            title="Create Account"
            description="Customer registration arrives in UTB-3 web step."
            ticket="UTB-3"
          />
        ),
      },
    ],
  },
];
