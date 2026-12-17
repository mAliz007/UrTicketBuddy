import React, { lazy } from "react";
import type { RouteObject } from "react-router-dom";
import { PublicLayout } from "@/layouts/PublicLayout";

const EventsPage = lazy(() => import("@/features/events/EventsPage"));
const EventDetailPage = lazy(() => import("@/features/events/EventDetailPage"));
const SearchPage = lazy(() => import("@/features/search/SearchPage"));
const ResaleMarketplacePage = lazy(
  () => import("@/features/resale/ResaleMarketplacePage"),
);
const HomePage = lazy(() => import("@/features/marketing/HomePage"));
const AboutPage = lazy(() => import("@/features/marketing/AboutPage"));
const FaqPage = lazy(() => import("@/features/marketing/FaqPage"));
const PartnerLandingPage = lazy(
  () => import("@/features/marketing/PartnerLandingPage"),
);
const PrivacyPolicyPage = lazy(
  () => import("@/features/marketing/PrivacyPolicyPage"),
);
const TermsPage = lazy(() => import("@/features/marketing/TermsPage"));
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
        path: "privacy",
        element: <PrivacyPolicyPage />,
      },
      {
        path: "terms",
        element: <TermsPage />,
      },
      {
        path: "events",
        element: <EventsPage />,
      },
      {
        path: "events/:eventId",
        element: <EventDetailPage />,
      },
      {
        path: "search",
        element: <SearchPage />,
      },
      {
        path: "resale",
        element: <ResaleMarketplacePage />,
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
