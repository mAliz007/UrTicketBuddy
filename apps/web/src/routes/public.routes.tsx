import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { PublicLayout } from "@/layouts/PublicLayout";

const ShellPlaceholderPage = lazy(() => import("@/pages/ShellPlaceholderPage"));
const HomePage = lazy(() => import("@/features/marketing/HomePage"));
const AboutPage = lazy(() => import("@/features/marketing/AboutPage"));
const FaqPage = lazy(() => import("@/features/marketing/FaqPage"));
const PartnerLandingPage = lazy(
  () => import("@/features/marketing/PartnerLandingPage"),
);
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
        element: <HomePage />,
      },
      {
        path: "about",
        element: <AboutPage />,
      },
      {
        path: "faq",
        element: <FaqPage />,
      },
      {
        path: "partners",
        element: <PartnerLandingPage />,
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
