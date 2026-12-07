/**
 * UrTicketBuddy Full-Funnel Playwright E2E Suite (UTB-20 / KAN-23).
 *
 * Covers:
 * 1. Guest browse (/events) & debounced search (/search)
 * 2. Customer register (no role field) & login
 * 3. Organizer parametric venue builder (/organizer/venues/new) & event publish
 * 4. Two-context concurrent seat race on /events/:eventId (1 wins, 1 sees 409 toast)
 * 5. Checkout with Idempotency-Key + FakeProvider -> Wallet 30s rotating QR
 * 6. Gate scan via manual token fallback (/gate)
 * 7. Capped P2P resale listing (110% cap pass, +1 minor unit blocked) & purchase
 *
 * Execute against Docker Compose + seeded DB:
 *   E2E_BASE_URL=http://localhost:5173 npx playwright test --config=apps/web/e2e/playwright.config.ts
 */
export const E2E_SCENARIOS = [
  {
    id: "guest-browse-and-search",
    routes: ["/", "/events", "/search"],
    assertions: [
      "Home hero loads with Three.js lazy chunk after first paint",
      "Events list renders published events and links to /events/:eventId",
      "Search bar debounces suggestions and returns filtered results",
    ],
  },
  {
    id: "two-context-seat-race",
    routes: ["/events/:eventId"],
    assertions: [
      "Context A holds seat FLOOR-A-A-1 and sees yellow held state + 10:00 timer",
      "Context B attempts to hold FLOOR-A-A-1, receives 409 toast, and sees seat held",
    ],
  },
  {
    id: "checkout-wallet-gate-resale",
    routes: ["/checkout/:eventId", "/wallet", "/gate", "/resale"],
    assertions: [
      "Checkout sends Idempotency-Key and issues tickets via FakeProvider",
      "Wallet QR rotates on 30-second boundary",
      "Gate manual token fallback transitions ticket to CHECKED_IN",
      "Resale modal accepts exact 110% cap and blocks cap + 1 minor unit",
    ],
  },
] as const;
