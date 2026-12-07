# UrTicketBuddy: Remaining Frontend Work (Deliverable 2)

Generated from the Jira board **Ticket Buddy (KAN)** on 4 Dec 2026.
Read `AGENTS.md` first. If this file and `AGENTS.md` disagree, stop and ask.

---

## 0. How to use this file with your IDE AI

1. Put this file in `docs/FRONTEND-PLAN.md` and add one line to the root `AGENTS.md`: `Frontend work follows docs/FRONTEND-PLAN.md`.
2. Give the agent **one step at a time**. Prompt: `Read AGENTS.md and docs/FRONTEND-PLAN.md. Do Step N only. Stop when its "Done when" list is met and show me the lint, typecheck and test output.`
3. Start with **Step 0 (audit)**. It is read-only and stops this plan from rebuilding anything that already exists in `apps/web`.
4. One step = one branch = one PR. Never start a step before everything in its **Needs** line is merged (or mocked, see section 3).

Naming rule for this repo: the plan ID `UTB-n` is canonical in branches, commits and migrations. The Jira key is `KAN-(n+3)`, and PR descriptions also cite the KAN key.
Example: branch `feat/UTB-12-seat-map-event-page`, commit `feat(seat-map): add level-of-detail zoom [UTB-12]`, PR body mentions `KAN-15`.

---

## 1. What is left (from Jira)

All frontend tickets are labelled `deliverable-2` and are **To Do**. Nothing in `apps/web` is marked done in Jira.

### 1a. Ticketed frontend work (10 tickets, 60 points)

| Step | Ticket            | Jira   | Title                                                  | Pts       |
| ---- | ----------------- | ------ | ------------------------------------------------------ | --------- |
| 1    | UTB-4             | KAN-7  | Web shell, design system and API client                | 5         |
| 3    | UTB-6             | KAN-9  | Static pages and Three.js showcase                     | 5         |
| 4    | UTB-27            | KAN-30 | Public events browse page and live featured events     | 3         |
| 5    | UTB-11 (web part) | KAN-14 | Search bar and results page (backend part is separate) | part of 5 |
| 6    | UTB-10            | KAN-13 | Organizer venue builder UI (Konva)                     | 8         |
| 7    | UTB-24            | KAN-27 | Organizer event management UI                          | 8         |
| 8    | UTB-26            | KAN-29 | Organizer onboarding and gate-staff management UI      | 5         |
| 9    | UTB-12            | KAN-15 | Customer seat map, event page and Google Maps          | 8         |
| 10   | UTB-28            | KAN-31 | Checkout UI                                            | 5         |
| 12   | UTB-25            | KAN-28 | Customer account screens (profile, order history)      | 5         |
| 15   | UTB-20            | KAN-23 | Playwright E2E and frontend performance                | 8         |

### 1b. Frontend work with NO open ticket (gaps)

These screens are listed in the acceptance criteria of tickets that Jira shows as **Done**, but those tickets were finished backend-first. The Jira board has no frontend ticket for them. **Verify in the repo during Step 0.** If they are missing, create tickets for them (suggested titles below).

| Step | Suggested ticket                           | Source (Done ticket) | What is missing                                                   | Est. pts |
| ---- | ------------------------------------------ | -------------------- | ----------------------------------------------------------------- | -------- |
| 2    | Auth screens                               | UTB-3 PR-3 (KAN-6)   | Login, register, OAuth callback, ProtectedRoute, real `useAuth()` | 3        |
| 11   | Wallet, dynamic QR and gate scanner UI     | UTB-14 (KAN-17)      | Ticket wallet with rotating QR, mobile scanner page               | 8        |
| 13   | Resale UI                                  | UTB-15 (KAN-18)      | List-for-resale modal, marketplace page, buyer flow               | 5        |
| 14   | Admin dashboard and organizer analytics UI | UTB-16 (KAN-19)      | Admin screens, audit log, commission, recharts analytics          | 8        |

Total remaining: about 60 ticketed points plus about 24 estimated for the gaps.

---

## 2. Order of work

```
Step 0  Audit (read-only)
Step 1  UTB-4  Web shell                         <- blocks everything below
Step 2  Auth screens                             <- blocks every protected route
        |
        +-- Public:     Step 3 UTB-6 -> Step 4 UTB-27 -> Step 5 search UI
        +-- Organizer:  Step 6 UTB-10 -> Step 7 UTB-24 -> Step 8 UTB-26
        +-- Customer:   Step 9 UTB-12 -> Step 10 UTB-28 -> Step 11 wallet/scanner
                         -> Step 12 UTB-25 -> Step 13 resale
        +-- Admin:      Step 14 admin + analytics
Step 15 UTB-20 E2E + performance (last, no new features)
```

The three branches (Public, Organizer, Customer) are independent once Steps 1 and 2 are merged, so two people or two agents can work in parallel. Steps 14 and 15 come last. Feature freeze applies before Step 15.

---

## 3. Backend items that still block or change the frontend

Several backend tickets are still **To Do** and affect the frontend. Do **not** wait for them: build against the contract in the ticket and a typed mock, and keep the contract names in one place.

| Backend ticket                                          | Status | What it changes for the frontend                                                                                                                                                                                                                                         | Frontend steps affected |
| ------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------- |
| UTB-29 (KAN-32) security blockers                       | To Do  | Hold/checkout routes become JWT-only. **Never send an `x-user-id` header.** Registration ignores any `role` field                                                                                                                                                        | 2, 9, 10                |
| UTB-30 (KAN-33) venues/events gaps                      | To Do  | `PUT /organizer/venues/{id}/layout`, `GET /events` filters, `PATCH /organizer/events/{id}`, real publish lock (409 `STRUCTURE_LOCKED`), 422 for invalid layouts                                                                                                          | 4, 6, 7                 |
| UTB-31 (KAN-34) hold + realtime contract                | To Do  | Final routes: `POST/DELETE /api/v1/events/{eventId}/seats/hold`, `GET /api/v1/events/{eventId}/seats/state`. Socket event `seat:state`, room `event:{eventId}`, client emits `room:join` / `room:leave`. Today's backend still uses `/checkout/hold` and `seats-updated` | 9                       |
| UTB-23 (KAN-26) orders history + organizer applications | To Do  | `GET /users/me/orders`, `GET /users/me/orders/{orderId}`, `POST /organizer/applications` do not exist yet                                                                                                                                                                | 8, 12                   |
| UTB-11 (KAN-14) Elasticsearch                           | To Do  | `GET /search/events`, `GET /search/suggest`                                                                                                                                                                                                                              | 4, 5                    |
| UTB-32 (KAN-35) wiring gaps                             | To Do  | Organizer reject endpoint, real `resaleStats` in analytics                                                                                                                                                                                                               | 14                      |
| UTB-33 (KAN-36) hardening                               | To Do  | Refresh token **cookie only** (no token in JSON bodies), CSRF protection on refresh, Redis throttler (more 429s)                                                                                                                                                         | 1, 2                    |

### Mock strategy (use in every step that depends on a To Do backend ticket)

- Create typed **MSW** handlers in `apps/web/src/mocks/` whose request and response types come from `packages/contracts`. Switch with `VITE_USE_MOCKS=true`.
- Put every route path and socket event name in **one file**, `apps/web/src/lib/endpoints.ts`. When UTB-31 or UTB-30 land, only that file changes.
- Mock the socket with a small fake `useSocket` that replays `seat:state` events.
- Tell the agent to confirm real paths from the controllers or from the endpoint-testing space delivered in UTB-22 (KAN-25) when a path is not in the ticket text.

---

## 4. Global rules for the agent (from AGENTS.md, frontend-relevant)

- Stack: React + Vite + TypeScript + Tailwind, TanStack Query, Zustand, `react-konva` (seat map, builder), plain `three` (hero), `recharts` (analytics), `@zxing/browser` (scanner), Vitest + Testing Library, Playwright. No Next.js.
- Types, zod schemas, enums, error codes and socket payloads come **only** from `packages/contracts`. Apps never import from other apps.
- Seat geometry comes only from `packages/venue-engine`. Never reimplement the math in the UI.
- Error envelope for every failure: `{ error: { code, message, details?, requestId } }`. Show `message` and field `details` in the UI.
- Pagination: `?page=&pageSize=` (max 100) returning `{ items, page, pageSize, total }`.
- Money is **integer minor units** everywhere. Format only at display time with one shared helper.
- Time is UTC. Convert to local time only for display.
- Seat state colors are fixed tokens: AVAILABLE green, HELD yellow, SOLD red, DISABLED grey.
- Every route is protected by default. Routes are registered with **one line** in the route table, inside your own feature folder.
- Do not store tokens in `localStorage`. Keep the access token in memory (Zustand) and rely on the httpOnly refresh cookie.
- Never log tokens, passwords or QR payloads. No `console.log`, no `any`, no `ts-ignore` without a comment and a ticket key.
- No new dependency without a one-line justification in the PR. Read env only through the Vite env schema; add every new variable to `.env.example`.
- Folder ownership: touch only your step's folder plus the route-table line. If another folder needs a change, make the smallest possible commit and name the owner in the PR.
- Definition of Done for every PR: acceptance criteria shown in the PR description (screenshots for UI), lint, typecheck and tests pass, loading / empty / error states exist, keyboard and screen-reader basics work, responsive from 360 px to 1440 px.

---

## 5. Steps

### Step 0: Audit (read-only, no commits)

**Prompt:** Inspect `apps/web`, `packages/contracts` and the API controllers. Report: (1) which of Steps 1-15 already exist fully, partly or not at all, (2) which endpoint paths and socket event names the backend currently exposes versus the ones in section 3, (3) any `x-user-id` usage or role field in registration calls. Output a table. Change nothing.

**Done when:** you have the table and have decided which steps to skip or shrink.

---

### Step 1: UTB-4 (KAN-7) Web shell, design system, API client

- Branch: `feat/UTB-4-web-shell` | Needs: nothing | Points: 5
- Folder: `apps/web` (+ additive `packages/contracts` only)

**Build**

1. React Router with route groups `public`, `customer`, `organizer`, `gate`, `admin`. Each group has a layout component and a lazy-loaded route table. Add a 404 page.
2. Tailwind tokens: the four seat colors (names are fixed: `seat-available`, `seat-held`, `seat-sold`, `seat-disabled`), brand colors, typography, spacing, light and dark themes.
3. Component kit in `src/components/ui`: Button, Input, Select, Modal, Toast, Skeleton, Table, Badge, Spinner, ErrorBoundary. Accessible by default (focus rings, aria labels, keyboard).
4. `src/lib/api.ts`: typed fetch wrapper, base URL from env, `credentials: include`, parses the error envelope, on 401 calls refresh **once** and retries. Refresh works through the cookie only (do not expect a token in the response body). Leave a single hook point where a CSRF header can be added later (UTB-33).
5. TanStack Query provider and query-key conventions; a documented Zustand example store in `src/stores`.
6. `src/lib/socket.ts`: `useSocket` hook (connect, `room:join` / `room:leave` with `{ eventId }`, typed handlers).
7. `src/lib/auth.ts`: exports the `useAuth()` interface and a mock provider. Document that Step 2 replaces the implementation and the interface must not change silently.
8. `src/lib/endpoints.ts` (all paths and event names, see section 3) and `src/mocks/` MSW setup.
9. `src/features/README.md` listing the folder convention and ownership.
10. Vitest + Testing Library tests for the component kit and the 401-refresh-retry logic.

**Do not:** build marketing pages, Konva or Three.js.

**Done when:** all routes render with the mock auth, the API client has tests for envelope parsing and refresh-retry, and `pnpm lint`, `typecheck`, `test` and `build` pass.

---

### Step 2: Auth screens (no open ticket, was UTB-3 PR-3)

- Suggested branch: `feat/UTB-3-auth-web` | Needs: Step 1 | Est. points: 3
- Folder: `apps/web/src/features/auth`

**Build**

1. Login and register pages with zod validation. **The register form has no role field**; new users are always CUSTOMER (UTB-29).
2. Google OAuth button and an OAuth callback route.
3. Real `useAuth()` implementation (replaces the mock without changing the interface): access token in memory, silent refresh on app load, logout.
4. `ProtectedRoute` with role check (`ADMIN`, `ORGANIZER`, `GATE_STAFF`, `CUSTOMER`) that redirects unauthenticated users to login and shows a 403 screen for the wrong role.
5. Handle 429 on login (throttling) with a clear message and retry-after text.
6. Component tests: login success and failure, protected redirect, wrong-role screen.

**Done when:** a user can register, log in, refresh the page and stay signed in, log out, and each route group enforces its role.

---

### Step 3: UTB-6 (KAN-9) Static pages and Three.js showcase

- Branch: `feat/UTB-6-static-3d-showcase` | Needs: Step 1 | Points: 5
- Folder: `apps/web/src/features/marketing`

**Build**

1. Home, About, FAQ (accessible accordion), Venue Partner landing, shared navbar and footer, following proposal section 11 mock-ups.
2. Home hero in plain `three` (for example a curved arc of seats around a stage with floating tickets), loaded with `React.lazy` so it never blocks first paint. Dispose geometries, materials and the renderer on unmount.
3. Fallback static hero for `prefers-reduced-motion` and when WebGL is unavailable.
4. Featured events carousel using mock data typed from `packages/contracts` (`EventSummary`) behind a hook named `useFeaturedEvents` (Step 4 switches it to the real API).
5. Responsive 360 px to 1440 px, semantic HTML, alt text.
6. Tests for navigation and the FAQ accordion; run Lighthouse CI locally and put the scores in the PR.

**Done when:** Lighthouse mobile on Home is performance 85+ and accessibility 95+, and the 3D chunk loads after first paint.

---

### Step 4: UTB-27 (KAN-30) Public events browse and live featured events

- Branch: `feat/UTB-27-public-events-browse` | Needs: Steps 1 and 3 (backend: UTB-30 for filters, or mock) | Points: 3
- Folder: `apps/web/src/features/events` (+ additive change in the marketing hook)

**Build**

1. `/events` page listing published events from `GET /api/v1/events` with filters and pagination. Link to the event page (Step 9) and the search page (Step 5).
2. `useFeaturedEvents` calls the real API. Mock data stays only as the test fixture.
3. Loading, empty and error states; responsive 360-1440 px.
4. Tests for the filters and the hook.

---

### Step 5: UTB-11 (KAN-14) Search UI (web part only)

- Branch: part of `feat/UTB-11-elasticsearch-search` (or a separate `feat/UTB-11-search-web` PR) | Needs: Step 1 (backend endpoints, or mock)
- Folder: `apps/web/src/features/search`

**Build**

1. Search bar with debounced suggestions using `GET /api/v1/search/suggest?q=`.
2. Results page using `GET /api/v1/search/events` (`q`, `city`, `category`, `from`, `to`, `lat`, `lng`, `radiusKm`, `sort`, `page`) with filter controls and pagination.
3. Works when the backend answers from the Postgres fallback (header `X-Search-Backend: postgres-fallback`); the UI looks the same.
4. Tests for debounce, keyboard navigation of suggestions and an empty result.

---

### Step 6: UTB-10 (KAN-13) Organizer venue builder (Konva)

- Branch: `feat/UTB-10-organizer-builder` | Needs: Step 1 (UTB-7 done; UTB-9 done; UTB-30 for layout PUT, or MSW mock) | Points: 8
- Folder: `apps/web/src/features/organizer-builder`

**Build**

1. Page layout: toolbar, canvas, property panel, tier panel.
2. Tools: add Grid, Arc, Table Cluster; set the stage focal point; draw obstruction polygons (grey, disabled). Parameters from the panel call `packages/venue-engine` and re-render.
3. Interaction: pan and zoom (wheel and pinch), drag, rotate handles, multi-select. A table cluster moves and rotates as one group; individual seats stay selectable for pricing.
4. Pricing: click or lasso seats, assign a tier and price; legend with the four state tokens.
5. Command stack for undo and redo. JSON export and import with `parseLayout`.
6. Autosave drafts with TanStack Query mutations to the venue endpoints; show saved / error status. Invalid layouts return 422 with details: show them next to the offending primitive.
7. Performance: cache Konva layers, no React component per seat, one Konva shape per seat group. Measure at 5,000 seats and put the numbers in the PR.

**Done when:** 60 FPS at 5,000 seats, undo/redo and import/export round-trip, tests for the command stack and serialization pass.

---

### Step 7: UTB-24 (KAN-27) Organizer event management UI

- Branch: `feat/UTB-24-organizer-event-management-ui` | Needs: Steps 1, 2, 6 (UTB-30 for PATCH and publish, or mock) | Points: 8
- Folder: `apps/web/src/features/organizer-events`, registered in the organizer route group

**Build**

1. "My events" list with status (draft, published, cancelled), filters and pagination.
2. Create/edit event form: title, description, banner, date/time, venue picker (venues from Step 6), ticket tiers and prices. Zod validation from `packages/contracts`; server errors from the error envelope.
3. Publish action with a confirmation that says the layout structure will lock. Handle `409 STRUCTURE_LOCKED`. Price edits stay allowed until the first sale.
4. Cancel event action and a read-only live availability summary.
5. Handle 403 gracefully (organizers only see their own events).
6. Component tests for form validation and the publish flow.

---

### Step 8: UTB-26 (KAN-29) Organizer onboarding and gate-staff management

- Branch: `feat/UTB-26-organizer-onboarding-gate-staff-ui` | Needs: Steps 1 and 2 (UTB-23 for applications, or mock) | Points: 5
- Folder: `apps/web/src/features/organizer-account`

**Build**

1. "Become an organizer" form wired to `POST /api/v1/organizer/applications`; show pending, approved and rejected states (with the reason on rejection).
2. Organizer area shows a waiting screen until the application is approved.
3. Gate-staff page: list, create (`POST /api/v1/organizer/gate-staff`) and disable scanner accounts for the organizer's tenant.
4. The Venue Partner landing page (Step 3) links to the application form.
5. Component tests for the application form and gate-staff creation.

---

### Step 9: UTB-12 (KAN-15) Customer seat map, event page, Google Maps

- Branch: `feat/UTB-12-seat-map-event-page` | Needs: Steps 1 and 2 (UTB-31 for final hold routes and socket names, or mock) | Points: 8
- Folders: `apps/web/src/features/events` (event page), `apps/web/src/features/seat-map`

**Build**

1. Event page: details, banner, tiers, Google Maps embed loaded lazily with `VITE_GOOGLE_MAPS_KEY` and a directions link. Handle a missing key without crashing.
2. Seat map with `react-konva` reading the `VenueLayout` from `GET /api/v1/events/{eventId}` (details, layout, availability summary).
3. Level of detail: below 60% zoom render section polygons with live counts from `sectionAggregates` (for example "VIP A: 14 left"); at 60% or more mount individual seats with row and number labels.
4. Live state: fetch the snapshot `GET /api/v1/events/{eventId}/seats/state`, then subscribe to `seat:state` in room `event:{eventId}` through `useSocket` (`room:join` / `room:leave`). On reconnect, refetch the snapshot. Batch socket updates per animation frame.
5. Click a seat: `POST /api/v1/events/{eventId}/seats/hold` with optimistic update. On `409 SEAT_ALREADY_HELD` roll back and show a toast with the conflicting seats. Respect `TOO_MANY_SEATS`.
6. Cart panel: countdown computed from the server `expiresAt` (10 minutes); removing a seat calls `DELETE` on the same path.
7. Continue button routes to `/checkout/:eventId` (placeholder route until Step 10).
8. Tests: seat-state reducer, countdown, optimistic rollback.

**Done when:** two browser tabs see each other's holds in real time, a reconnect resyncs, and the map holds 60 FPS at 5,000 seats (put the number in the PR).

---

### Step 10: UTB-28 (KAN-31) Checkout UI

- Branch: `feat/UTB-28-checkout-ui` | Needs: Steps 2 and 9 | Points: 5
- Folder: `apps/web/src/features/checkout`, route `/checkout/:eventId`

**Build**

1. Cart review: 10-minute hold countdown from the server `expiresAt`, price breakdown in minor units formatted for display, release holds when a seat is removed.
2. Payment step per provider (Stripe test mode, Safepay, FakeProvider chosen by env/config). Send an `Idempotency-Key` header on `POST /api/v1/checkout/orders`: generate one key per checkout attempt and reuse it on a network retry.
3. Handle `HOLD_EXPIRED` (return to the seat map with a toast) and payment failure (holds released, clear message).
4. Success page shows the order and links to the wallet (Step 11).
5. Tests for the countdown, an expired hold and a duplicate submit.

**Before coding:** read `CheckoutController` and the contracts to confirm the real request and response shapes. Do not assume.

---

### Step 11: Wallet, dynamic QR and gate scanner (no open ticket, was UTB-14 web part)

- Suggested branch: `feat/UTB-14-wallet-gate-web` | Needs: Steps 1, 2, 10 | Est. points: 8
- Folders: `apps/web/src/features/wallet`, `apps/web/src/features/gate`

**Build (wallet)**

1. Ticket list from `GET /api/v1/users/me/tickets`.
2. QR component that fetches `GET /api/v1/tickets/{ticketId}/dynamic-qr` and refreshes aligned to the server 30-second window (`window = floor(unixSeconds / 30)`), with a countdown ring. Add a small QR rendering library (justify in the PR).

**Build (gate scanner, role GATE_STAFF or ORGANIZER)** 3. Mobile-first scanner page using `@zxing/browser` and `POST /api/v1/gate/scan`. 4. Result screens VALID, USED, INVALID, EXPIRED with haptic (`navigator.vibrate`) and sound feedback. 5. Manual token input fallback (needed because headless cameras are unreliable; Step 15 uses it). 6. Optional small panel for `GET /api/v1/gate/metrics` (scan counts, entry velocity). 7. Never log or persist the QR payload. 8. Tests: QR window alignment, each result state, manual fallback.

---

### Step 12: UTB-25 (KAN-28) Customer account screens

- Branch: `feat/UTB-25-customer-account-screens` | Needs: Steps 1 and 2 (UTB-23 for order history, or mock) | Points: 5
- Folder: `apps/web/src/features/account`

**Build**

1. Profile page reading and editing `GET/PUT /api/v1/users/me/profile`, validation, success and error toasts.
2. Order history list and order detail using `GET /api/v1/users/me/orders` and `/{orderId}`; link each ticket to the wallet.
3. Protected routes in the customer group; empty and loading states.
4. Component tests for the profile form and order list.

---

### Step 13: Resale UI (no open ticket, was UTB-15 web part)

- Suggested branch: `feat/UTB-15-resale-web` | Needs: Step 11 | Est. points: 5
- Folders: `apps/web/src/features/resale`, small addition in `features/wallet`

**Build**

1. "List for resale" modal in the wallet (`POST /api/v1/resale/listings`). Use the shared `maxResalePrice(faceMinor)` from `packages/contracts` (`floor(face * 110 / 100)`) to show the cap and block submitting above it. The server stays the authority.
2. Seller can lower the price or withdraw (`PATCH /api/v1/resale/listings/{listingId}`), never raise above the cap.
3. Marketplace page: public browse by event (`GET /api/v1/resale/listings`).
4. Buyer flow: `POST /api/v1/resale/listings/{listingId}/purchase` through the payment step; handle "listing no longer available" when two buyers race.
5. Checked-in tickets cannot be listed: disable the action with an explanation.
6. Tests: cap boundary (exactly 110% passes, one minor unit above fails), withdraw, lost race.

---

### Step 14: Admin dashboard and organizer analytics UI (no open ticket, was UTB-16 web part)

- Suggested branch: `feat/UTB-16-admin-analytics-web` | Needs: Steps 1, 2 (UTB-32 for organizer reject and real `resaleStats`, or mock) | Est. points: 8
- Folder: `apps/web/src/features/admin`

**Build**

1. Admin dashboard: orders (flag with `PATCH /api/v1/admin/orders/{orderId}/flag`), ticket revocation with a required reason (`DELETE /api/v1/admin/tickets/{ticketId}`), users (suspend), organizers (approve / reject with a reason), global commission rate (read and change), audit log (`GET /api/v1/admin/audit-logs`, filterable and paginated).
2. Organizer analytics page using `GET /api/v1/organizer/analytics/{eventId}` and `recharts`: revenue, entry velocity in 5-minute buckets, hold drop-off rate, resale activity. Organizers only see their own events; handle 403.
3. Confirm exact admin paths for approve, reject, suspend and commission from the controllers or the UTB-22 endpoint space before coding.
4. Tests: role-gated routes, confirm dialogs for destructive actions, an empty chart state.

---

### Step 15: UTB-20 (KAN-23) E2E tests and frontend performance

- Branch: `test/UTB-20-e2e-frontend-perf` | Needs: Steps 9, 10, 11, 13 merged; feature freeze in effect | Points: 8
- Folder: `apps/web/e2e`, additive CI change coordinated with the infra owner

**Build**

1. Seed script `scripts/seed-e2e.ts` and use the `FakeProvider` payment adapter.
2. Playwright specs: guest browse and search; register and login; organizer builds a venue and publishes an event; **two browser contexts race for the same seat** (one wins, the other sees a conflict toast and a yellow seat); full checkout; wallet QR value changes after 30 seconds; gate scan using the manual-token fallback; resale listing at the cap, rejection above it, purchase and old QR rejected.
3. CI job that runs Docker Compose, seeds, runs Playwright and uploads traces and videos.
4. Performance: Three.js and Konva in separate lazy chunks, bundle budget check in CI, Lighthouse CI thresholds (performance 85, accessibility 95 on Home and Event pages), axe checks on key pages.
5. A script that measures canvas FPS with 5,000 and 10,000 seats and writes `docs/frontend-perf.md`. Fix regressions in `apps/web` only.

**Do not** add product features. File issues for backend bugs instead of fixing other modules.

---

## 6. Progress checklist

- [x] Step 0 Audit
- [x] Step 1 UTB-4 Web shell (KAN-7)
- [x] Step 2 Auth screens
- [x] Step 3 UTB-6 Static pages + Three.js (KAN-9)
- [x] Step 4 UTB-27 Public events browse (KAN-30)
- [x] Step 5 Search UI (UTB-11 web part, KAN-14)
- [x] Step 6 UTB-10 Organizer venue builder (KAN-13)
- [x] Step 7 UTB-24 Organizer event management (KAN-27)
- [x] Step 8 UTB-26 Organizer onboarding + gate staff (KAN-29)
- [x] Step 9 UTB-12 Seat map + event page (KAN-15)
- [x] Step 10 UTB-28 Checkout UI (KAN-31)
- [x] Step 11 Wallet + QR + gate scanner (KAN-38)
- [x] Step 12 UTB-25 Customer account screens (KAN-28)
- [x] Step 13 Resale UI (KAN-39)
- [x] Step 14 Admin + analytics UI (KAN-40)
- [x] Step 15 UTB-20 E2E + performance (KAN-23)

## 7. Finish every step with this summary

What changed, how to run it, what is left, any decision the team must confirm, and the lint / typecheck / test output.
