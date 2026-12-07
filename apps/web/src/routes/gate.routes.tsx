import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { GateLayout } from "@/layouts/GateLayout";

const ShellPlaceholderPage = lazy(() => import("@/pages/ShellPlaceholderPage"));

export const gateRoutes: RouteObject[] = [
  {
    path: "gate",
    element: <GateLayout />,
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
