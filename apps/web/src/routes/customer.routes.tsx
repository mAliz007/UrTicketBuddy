import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { CustomerLayout } from "@/layouts/CustomerLayout";

const ShellPlaceholderPage = lazy(() => import("@/pages/ShellPlaceholderPage"));

export const customerRoutes: RouteObject[] = [
  {
    element: <CustomerLayout />,
    children: [
      {
        path: "wallet",
        element: (
          <ShellPlaceholderPage
            title="Ticket Wallet"
            description="Dynamic QR ticket wallet arrives in UTB-14 web step."
            ticket="UTB-14"
          />
        ),
      },
      {
        path: "account",
        element: (
          <ShellPlaceholderPage
            title="Account"
            description="Profile and order history arrive in UTB-25."
            ticket="UTB-25"
          />
        ),
      },
      {
        path: "resale",
        element: (
          <ShellPlaceholderPage
            title="Resale Marketplace"
            description="Capped P2P resale marketplace arrives in UTB-15 web step."
            ticket="UTB-15"
          />
        ),
      },
      {
        path: "checkout/:eventId",
        element: (
          <ShellPlaceholderPage
            title="Checkout"
            description="Order checkout flow arrives in UTB-28."
            ticket="UTB-28"
          />
        ),
      },
    ],
  },
];
