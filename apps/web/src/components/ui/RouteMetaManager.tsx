import { useEffect } from "react";
import { useLocation } from "react-router-dom";

interface PageMeta {
  title: string;
  description: string;
}

const ROUTE_META: Array<{ match: (path: string) => boolean; meta: PageMeta }> =
  [
    {
      match: (p) => p === "/",
      meta: {
        title: "UrTicketBuddy — Fair Tickets, Real Seats",
        description:
          "Pick your exact seat on a live 60 FPS venue map, hold it atomically for 10 minutes, enter with a 30-second rotating QR pass, and trade on a 110% capped resale market.",
      },
    },
    {
      match: (p) => p === "/events",
      meta: {
        title: "Browse Live Events | UrTicketBuddy",
        description:
          "Browse upcoming concerts, sports, theatre, and conferences with real-time seat availability and upfront ticket pricing.",
      },
    },
    {
      match: (p) => p.startsWith("/events/"),
      meta: {
        title: "Select Seats — Live Venue Map | UrTicketBuddy",
        description:
          "Inspect live seat availability and place an atomic 10-minute hold on your exact seats before checkout.",
      },
    },
    {
      match: (p) => p === "/search",
      meta: {
        title: "Search Events by City, Date & Distance | UrTicketBuddy",
        description:
          "Search live events across Pakistan by artist, venue, city, category, date range, or geographic radius.",
      },
    },
    {
      match: (p) => p === "/resale",
      meta: {
        title: "110% Capped Fan-to-Fan Resale Marketplace | UrTicketBuddy",
        description:
          "Buy and sell verified fan tickets capped strictly at 110% of face value with automatic cryptographic QR key rotation.",
      },
    },
    {
      match: (p) => p === "/about",
      meta: {
        title: "About Our Anti-Scalping Architecture | UrTicketBuddy",
        description:
          "Learn how UrTicketBuddy combines parametric Konva maps, Redis+Lua atomic holds, HKDF dynamic QR tokens, and capped P2P resale.",
      },
    },
    {
      match: (p) => p === "/faq",
      meta: {
        title: "Frequently Asked Questions | UrTicketBuddy",
        description:
          "Answers on 10-minute seat holds, 30-second dynamic QR entry passes, 110% resale price caps, and organizer onboarding.",
      },
    },
    {
      match: (p) => p === "/partners",
      meta: {
        title: "Venue Partners & Event Organizers | UrTicketBuddy",
        description:
          "Host high-concurrency ticket drops with our 60 FPS parametric venue builder, turnstile gate scanner accounts, and live telemetry.",
      },
    },
    {
      match: (p) => p === "/privacy",
      meta: {
        title: "Privacy Policy | UrTicketBuddy",
        description:
          "How UrTicketBuddy collects, protects, and retains account, order, httpOnly session cookie, and dynamic QR admission data.",
      },
    },
    {
      match: (p) => p === "/terms",
      meta: {
        title: "Terms & Conditions | UrTicketBuddy",
        description:
          "Box Office rules governing 10-minute seat holds, ticket purchases, dynamic QR venue entry, 110% resale caps, and organizer publishing.",
      },
    },
    {
      match: (p) => p === "/login",
      meta: {
        title: "Sign In | UrTicketBuddy",
        description:
          "Sign in to UrTicketBuddy to access your rotating QR ticket wallet, order history, and organizer studio.",
      },
    },
    {
      match: (p) => p === "/register",
      meta: {
        title: "Create Customer Account | UrTicketBuddy",
        description:
          "Create a free UrTicketBuddy account to hold live seats, receive dynamic QR tickets, and trade on the capped resale market.",
      },
    },
    {
      match: (p) => p.startsWith("/auth/"),
      meta: {
        title: "Completing Sign-In | UrTicketBuddy",
        description: "Completing secure OAuth authentication session.",
      },
    },
    {
      match: (p) => p.startsWith("/checkout/"),
      meta: {
        title: "Secure Checkout | UrTicketBuddy",
        description:
          "Complete payment within your 10-minute seat hold window with retry-safe idempotency protection.",
      },
    },
    {
      match: (p) => p.startsWith("/resale/checkout/"),
      meta: {
        title: "Resale Checkout | UrTicketBuddy",
        description:
          "Complete payment for a verified 110% capped resale ticket with atomic ownership transfer and QR seed rotation.",
      },
    },
    {
      match: (p) => p === "/wallet",
      meta: {
        title: "Ticket Wallet — Dynamic QR Passes | UrTicketBuddy",
        description:
          "View your active event passes with 30-second rotating HMAC-SHA256 QR codes or list eligible tickets for capped resale.",
      },
    },
    {
      match: (p) => p === "/account",
      meta: {
        title: "Account & Order History | UrTicketBuddy",
        description:
          "Manage your customer profile details and inspect completed ticket order receipts.",
      },
    },
    {
      match: (p) => p === "/organizer",
      meta: {
        title: "Organizer Studio & Onboarding | UrTicketBuddy",
        description:
          "Apply for organizer verification or access your venue builder, event publishing schedule, and gate staff roster.",
      },
    },
    {
      match: (p) => p.startsWith("/organizer/venues"),
      meta: {
        title: "Parametric Venue Builder | UrTicketBuddy Studio",
        description:
          "Draft grids, curved arena arcs, table clusters, obstructions, and pricing tiers at 60 FPS.",
      },
    },
    {
      match: (p) => p.startsWith("/organizer/events"),
      meta: {
        title: "Manage Events | UrTicketBuddy Studio",
        description:
          "Create draft events, configure ticket tiers, publish on-sale drops, and monitor live seat availability.",
      },
    },
    {
      match: (p) => p.startsWith("/organizer/gate-staff"),
      meta: {
        title: "Gate Staff Credentials | UrTicketBuddy Studio",
        description:
          "Provision and manage tenant-scoped turnstile QR scanner accounts.",
      },
    },
    {
      match: (p) => p.startsWith("/organizer/analytics"),
      meta: {
        title: "Live Event Analytics | UrTicketBuddy Studio",
        description:
          "Track gross ticket revenue, seat occupancy, hold drop-off rate, resale volume, and 5-minute gate entry velocity.",
      },
    },
    {
      match: (p) => p.startsWith("/gate"),
      meta: {
        title: "Turnstile Gate Scanner | UrTicketBuddy",
        description:
          "Verify dynamic 30-second QR entry passes via camera or manual fallback with instant replay protection.",
      },
    },
    {
      match: (p) => p.startsWith("/admin"),
      meta: {
        title: "Admin Moderation & Audit Console | UrTicketBuddy",
        description:
          "Manage organizer partner applications, user accounts, fraud reviews, ticket revocations, resale fees, and immutable audit logs.",
      },
    },
  ];

const FALLBACK_META: PageMeta = {
  title: "Page Not Found (404) | UrTicketBuddy",
  description: "The requested page could not be found on UrTicketBuddy.",
};

function setMetaContent(
  selector: string,
  attr: "name" | "property",
  key: string,
  content: string,
) {
  if (typeof document === "undefined") return;
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

export function applyDocumentMeta({ title, description }: PageMeta): void {
  if (typeof document === "undefined") return;
  document.title = title;
  setMetaContent(
    'meta[name="description"]',
    "name",
    "description",
    description,
  );
  setMetaContent('meta[property="og:title"]', "property", "og:title", title);
  setMetaContent(
    'meta[property="og:description"]',
    "property",
    "og:description",
    description,
  );
  setMetaContent('meta[name="twitter:title"]', "name", "twitter:title", title);
  setMetaContent(
    'meta[name="twitter:description"]',
    "name",
    "twitter:description",
    description,
  );
}

/**
 * Optional per-page override hook for dynamic titles (e.g. EventDetailPage).
 */
export function usePageMeta(title?: string, description?: string): void {
  useEffect(() => {
    if (!title) return;
    applyDocumentMeta({
      title,
      description:
        description ??
        "Select your exact seats in real time with atomic 10-minute holds on UrTicketBuddy.",
    });
  }, [title, description]);
}

/**
 * Automatically sets a unique SEO <title> and <meta name="description"> for every route,
 * and scrolls the window back to the top on route navigation.
 */
export function RouteMetaManager(): null {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const matched =
      ROUTE_META.find((entry) => entry.match(pathname))?.meta ?? FALLBACK_META;
    applyDocumentMeta(matched);

    if (typeof window !== "undefined" && !hash) {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      } catch {
        window.scrollTo(0, 0);
      }
    }
  }, [pathname, hash]);

  return null;
}
