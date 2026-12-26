import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { UserRole } from "@urticketbuddy/contracts";
import { CustomerLayout } from "@/layouts/CustomerLayout";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";

const CheckoutPage = lazy(() => import("@/features/checkout/CheckoutPage"));
const ResaleCheckoutPage = lazy(
  () => import("@/features/resale/ResaleCheckoutPage"),
);
const WalletPage = lazy(() => import("@/features/wallet/WalletPage"));
const AccountPage = lazy(() => import("@/features/account/AccountPage"));

export const customerRoutes: RouteObject[] = [
  {
    element: (
      <ProtectedRoute
        allowedRoles={[
          UserRole.CUSTOMER,
          UserRole.ATTENDEE,
          UserRole.ORGANIZER,
          UserRole.ADMIN,
        ]}
      >
        <CustomerLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        path: "wallet",
        element: <WalletPage />,
      },
      {
        path: "account",
        element: <AccountPage />,
      },
      {
        path: "checkout/:eventId",
        element: <CheckoutPage />,
      },
      {
        path: "resale/checkout/:listingId",
        element: <ResaleCheckoutPage />,
      },
    ],
  },
];
