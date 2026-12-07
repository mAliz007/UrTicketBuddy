import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { PublicLayout } from "@/layouts/PublicLayout";

const ShellPlaceholderPage = lazy(() => import("@/pages/ShellPlaceholderPage"));
const LoginPage = lazy(() => import("@/features/auth/LoginPage"));
const RegisterPage = lazy(() => import("@/features/auth/RegisterPage"));
const OAuthCallbackPage = lazy(
  () => import("@/features/auth/OAuthCallbackPage"),
);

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
        element: <LoginPage />,
      },
      {
        path: "register",
        element: <RegisterPage />,
      },
      {
        path: "auth/callback",
        element: <OAuthCallbackPage />,
      },
      {
        path: "auth/google/callback",
        element: <OAuthCallbackPage />,
      },
    ],
  },
];
