# AGENTS.md: UrTicketBuddy

## 1. Project

High-concurrency event ticketing platform: parametric venue builder (Konva), Redis + Lua seat locks, time-decaying dynamic QR tickets, capped P2P resale. Requirements live in the project proposal (docs/proposal). Read your Jira ticket first. If this file and a ticket disagree, stop and ask the team; do not guess.

## 2. Frozen decisions (change only through an ADR in docs/adr)

- D-1 Backend is NestJS + TypeScript. Frontend is React + Vite + Tailwind (no Next.js).
- D-2 Ticket status: ISSUED -> CHECKED_IN, plus VOID and REVOKED.
- D-3 QR token is HMAC-SHA256 over ticketId + 30-second window. Key = HKDF(MASTER_TICKET_SECRET, ticketId + seed_version). Rotating = increment seed_version.
- D-4 Payments go through the PaymentProvider interface (Stripe test mode, Safepay, FakeProvider).
- D-5 Live deploy on Oracle Cloud Infrastructure (OCI) Always Free Tier (Ampere A1 ARM64 / Docker Compose & K3s per ADR-0002); Kubernetes manifests validated on kind; Railway and AWS optional.
- D-6 Three backend services only: api (modular monolith), realtime (Socket.io), worker (BullMQ).
- D-7 Libraries: TypeORM (Postgres), Mongoose (MongoDB), ioredis, BullMQ, zod, Jest + Supertest + Testcontainers, k6, Vitest + Playwright on the web, pnpm + Turborepo.
- Money is always integer minor units. Time is UTC. IDs are UUIDs except seat IDs (`<sectionId>-<row>-<number>`).

## 3. Repo layout and ownership (CODEOWNERS mirrors this)

```
apps/web              React SPA: src/features/<feature>, src/components/ui, src/lib
apps/api              NestJS core API: src/modules/<module>, src/common (ports, guards)
apps/realtime         Socket.io gateway (Redis adapter)
apps/worker           BullMQ processors
packages/contracts    zod schemas, DTO types, enums, error codes, job and socket payloads
packages/venue-engine pure TS parametric layout math (no DOM)
packages/redis-scripts Lua scripts + typed wrappers
packages/db           TypeORM data source, entities, migrations
packages/config       tsconfig, eslint, prettier, env loader
infra/                docker, nginx, k8s, loadtests, scripts
docs/                 adr, runbooks, reports
```

- Member A owns: infra/, .github/, packages/config, packages/db tooling, api modules auth, users, admin, analytics, search; web features auth, admin, search.
- Member B owns: apps/web shell and features marketing, events, seat-map, organizer-builder, organizer-events, organizer-account, account; packages/venue-engine; api modules venues, events.
- Member C owns: packages/redis-scripts, apps/realtime, apps/worker, api modules seats, checkout, tickets, gate, resale; web features checkout, wallet, gate, resale; infra/loadtests.
- Exception: UTB-28 (checkout UI) is built by Member B inside `features/checkout`, with Member C as reviewer for payment contracts.
- Never edit another owner's directory without asking in the PR. Trivial fixes are allowed with the owner as reviewer.
- Apps never import from each other. Share code only through packages/*.

## 4. Commands

- `pnpm i` | `pnpm dev` | `docker compose up -d` (add `--profile scale` for 2 realtime replicas)
- `pnpm graphify` | `pnpm lint` | `pnpm typecheck` | `pnpm test` | `pnpm build` (all run through Turborepo)
- `pnpm db:migrate` | `pnpm db:revert` | `pnpm db:generate` | `pnpm db:check`
- `pnpm search:reindex` | `k6 run infra/loadtests/<scenario>.js`
- Ports: web 5173, api 3000, realtime 3001, worker 3002, nginx 80, postgres 5432, pgbouncer 6432, mongo 27017, redis 6379, elasticsearch 9200, pgadmin 5050. Apps connect to Postgres through PgBouncer (6432).

## 5. Git workflow

- One ticket = one main feature branch. Branch format: `<type>/UTB-<n>-<slug>` (feat, fix, chore, ci, docs, test).
- **Jira mapping:** the plan ID `UTB-n` stays canonical in branches, commits and migrations. The Jira key is `KAN-(n+3)`, and PR descriptions also cite the KAN key.
- **Sub-tasking:** For large tickets, break the main feature branch into sub-tasks. Branch these sub-tasks off the main feature branch using the format: `<type>/UTB-<n>-<slug>--<sub-task>` with a double hyphen (e.g., `feat/UTB-5-seat-lock--lua-scripts`). Do not use a slash after the feature branch name: git cannot hold `feat/UTB-5-seat-lock` and `feat/UTB-5-seat-lock/lua-scripts` at the same time. Merge sub-tasks back into the main feature branch before opening the final PR to `main`. The full delivery loop is in section 14.
- Never push to main. Squash merge. Rebase on main at least once a day and before opening a PR.
- Keep PRs under about 400 changed lines where possible. Split the rest.
- Another member reviews every PR. Do not merge with failing CI.
- If your ticket needs a contract change, open a small contract-only PR first and merge it before the feature PR.

## 6. Code and API conventions

- REST under /api/v1. Validate every input with zod schemas from packages/contracts. Reject unknown fields.
- Error envelope for every failure: `{ error: { code, message, details?, requestId } }`. Error codes are an enum in packages/contracts.
- Pagination: `?page=&pageSize=` (max 100) returning `{ items, page, pageSize, total }`.
- POST endpoints that move money or create orders require an Idempotency-Key header.
- Every route is protected by default. Use `@Public()` to opt out and `@Roles(...)` to restrict. Tenant-owned resources use OwnershipGuard.
- Controllers are thin; logic lives in services. Modules talk to each other through exported services or the ports in apps/api/src/common/ports, never by reaching into another module's files.
- No `any`, no `ts-ignore` without a comment and a ticket key. No `console.log`; use the Nest logger with request ids. Never log tokens, passwords or QR payloads.
- Config comes only from the zod env schema in packages/config. Add every new variable to .env.example. No secrets in git.

## 7. Registry: Redis keys, queues, events, ports

Change an entry only through a contract PR. Key names contain no spaces.

- `seat_lock:{<eventId>}:<seatId>` = userId, TTL 600
- `seat_sold:{<eventId>}` = SET of seatIds
- `hold_expiry:{<eventId>}` = ZSET (score = expiry ms, member = seatId)
- `user_holds:{<eventId>}:<userId>` = SET of seatIds
- `bf:tickets` = RedisBloom filter of ticket ids (prefilter only; never used to approve a scan)
- `qr_nonce:<ticketId>:<window>` = SET NX EX 60
- `resale_lock:<listingId>` = buyer id, TTL 300
- `rate:<route>:<key>` = throttler counters
- Redis pub/sub channel: `seat.state` (payload SeatStateEvent)
- Socket.io: server emits `seat:state` to room `event:{eventId}`; client emits `room:join` and `room:leave` with `{ eventId }`
- BullMQ queues: hold-expiry, search-index, order-notifications, ticket-seed-rotation. Job payload types live in packages/contracts.
- In-process domain events: ticket.issued, ticket.transferred
- Ports (apps/api/src/common/ports): EventSeatCatalogPort (implemented by B), PlatformSettingsPort (implemented by A), PaymentProvider (implemented by C)
- Seat state colors: AVAILABLE green, HELD yellow, SOLD red, DISABLED grey

## 8. Databases and migrations

- Postgres is the source of truth for money, orders, tickets and users. MongoDB stores venue layouts only. Redis holds transient seat state only. Elasticsearch is a read model.
- Table owners: A users, refresh_tokens, platform_settings, audit_logs. B venues, events, ticket_tiers, event_seats. C orders, order_items, payments, payment_events, tickets, gate_scans, resale_listings, ledger_entries.
- Never touch Postgres during seat selection; only checkout finalization writes tickets.
- Migrations: file name `<timestamp>-UTB-<n>-<description>`. Forward and revert must both work. Never edit a merged migration; add a new one. Never use synchronize. Each ticket adds its own migration files and never reorders existing ones.
- Every table has a primary key; every foreign key column has an index; audit_logs is append-only.
- **Agents write migration files but never apply them.** Do not run `pnpm db:migrate` or `pnpm db:revert` against any persistent or shared database (dev, staging, OCI or any other). Applying and reverting is proven by the CI migrations job, and a human applies migrations to real databases after the PR is merged.

## 9. Definition of Done (every ticket)

- All acceptance criteria met and demonstrated in the PR description (commands run, screenshots for UI).
- Lint, typecheck, unit and integration tests pass in CI; new logic has tests. Money, locking and auth code needs tests for failure paths.
- Migrations apply and revert cleanly and `db:check` passes, as proven by the CI migrations job. The agent does not apply migrations itself (section 8, section 14.6).
- Workspace architecture is mapped and updated (`pnpm graphify` runs cleanly).
- No new dependency without a one-line justification in the PR.
- **A proper README is created/updated for the specific task/module, relevant parent READMEs are updated, and the global root README is maintained.** API changes reflected in contracts.
- **Root CHANGELOG.md is maintained:** Every ticket must update root `CHANGELOG.md` with a timestamped entry (Date in YYYY-MM-DD, Ticket key, Branch names, and detailed deliverables).
- **Frontend tickets also:** loading, empty and error states exist; keyboard and screen-reader basics work; responsive from 360 px to 1440 px; UI screenshots in the PR (see section 13).
- No TODO without a ticket key. No dead code, no commented-out blocks.
- Another member has reviewed and approved.

## 10. Shared files: avoid conflicts

- Additive-only edits in packages/contracts/src/index.ts (add your own file and one export line), docker-compose.yml, infra/nginx, root package.json, and CHANGELOG.md.
- pnpm-lock.yaml conflicts: take main's version and run `pnpm i` again; never hand-edit.
- New routes in apps/web are added in your own feature folder and registered with one line in the route table.
- If your task requires a change in a file you do not own, make the smallest possible change in its own commit and name the owner in the PR.

## 11. Rules for AI agents (Google Antigravity IDE)

1. Read this file and the Jira ticket before writing code. Do only what the ticket says; do not refactor unrelated code or add features.
2. When given a main feature prompt, break the prompt down into logical sub-tasks. Create and work on sub-branches (e.g., `feat/UTB-1-scaffold--monorepo-setup`) before merging them back to the main feature branch.
3. Work only on the branch named in the ticket/sub-task. Never commit to main, rewrite shared history or force-push someone else's branch.
4. Do not change contracts, key names, queue names, ports or frozen decisions without a contract PR approved by the team.
5. Stay inside your owned directories. If you are blocked by another member's unfinished work, code against the port or mock named in the ticket and say so in the PR.
6. Write tests first for locking, money, authorization and parsing logic.
7. Run lint, typecheck, tests, and `pnpm graphify` before declaring a task done, and paste the results. Regularly run graphify when adding new modules or packages to visualize architecture changes.
8. Never invent credentials or API keys; use environment variables and .env.example.
9. **Always document your work.** Create a proper README for every task or module you work on, update the relevant parent READMEs to link to it, maintain the global README in the root directory, and maintain a proper progress ledger in root `CHANGELOG.md` recording what was done and the date it was completed for every ticket.
10. If a requirement is ambiguous or two documents disagree, stop and ask instead of choosing silently.
11. Finish with a short summary: what changed, how to run it, what is left, and any decision the team must confirm.
12. Deliver every ticket through the loop in section 14: sub-branches, local checks, push, CI green, PR with `gh`, then the next task.
13. **Never merge a PR, and never apply a DB migration.** A human merges PRs after review, and a human applies migrations to real databases. Write the migration file and its tests, then stop.

## 12. PR, Commit, and Database Documentation Standards

**Commit Messages:**
Use Conventional Commits with the ticket key at the end.
Format: `<type>(<scope>): <description> [UTB-<n>]`
Example: `feat(seats): add atomic hold script [UTB-5]`

**PR Titles:**
Format: `<type>: [UTB-<n>] <Ticket Summary>`
Example: `feat: [UTB-13] Checkout, orders and payment webhooks`

**PR Descriptions:**
Every PR description must be highly detailed and include the following:

- **Summary of Changes:** What features, fixes, or configurations were implemented.
- **Database & Migration Audit (Mandatory):** Explicitly list **all** database changes. You must document exactly what migrations were run and detail the schema changes by going through the new migration files line-by-line. State that the agent did not apply the migrations and link the CI migrations job run as proof. For frontend-only PRs, write "No database changes."
- **Seed Data:** Clearly list what database seeds were added, updated, or modified during the ticket. For frontend-only PRs, write "No seed changes" or list any E2E seed script changes.
- **Proof of Work:** Paste command outputs for linting, testing, and building. Include `pnpm graphify` visual output, and UI screenshots/videos where applicable.
- **README & Changelog Updates:** Confirm that relevant task READMEs, the root README, and root `CHANGELOG.md` are updated with the completion date and ticket deliverables.
- **Jira:** cite both the UTB key and the KAN key.

## 13. Frontend rules (apps/web)

The step-by-step frontend plan is `docs/FRONTEND-PLAN.md`. Do one step per branch. These rules apply to every web ticket.

- **Stack:** React + Vite + TypeScript + Tailwind, TanStack Query for server state, Zustand for client state, `react-konva` (seat map and organizer builder), plain `three` (hero), `recharts` (analytics), `@zxing/browser` (scanner), Vitest + Testing Library, Playwright.
- **Contracts:** types, zod schemas, enums, error codes and socket payloads come only from `packages/contracts`. Seat geometry comes only from `packages/venue-engine`; never reimplement the math in the UI.
- **Endpoints in one place:** every API path and socket event name lives in `apps/web/src/lib/endpoints.ts`. When a backend route or event name changes, only that file changes.
- **Mocks:** when the backend for a step is not merged, use typed MSW handlers in `apps/web/src/mocks/` (types from contracts, switch with `VITE_USE_MOCKS=true`) and say so in the PR.
- **Errors and lists:** show the error envelope `message` and field `details`. Pagination follows section 6.
- **Money and time:** integer minor units everywhere, formatted only at display time with one shared helper. Time is UTC, converted to local time only for display.
- **Seat colors** are the fixed Tailwind tokens `seat-available`, `seat-held`, `seat-sold`, `seat-disabled`.
- **Auth and tokens:** the access token lives in memory (Zustand); never store tokens in `localStorage`. The refresh token is an httpOnly cookie only. Never send an `x-user-id` header. The register form has no role field. Never log or persist tokens or QR payloads.
- **Routes:** every route is protected by default and added with one line to the route table from your own feature folder.
- **Realtime:** join and leave rooms with `room:join` / `room:leave` and `{ eventId }`; listen for `seat:state`. After a reconnect, refetch the snapshot.
- **Idempotency:** `POST /api/v1/checkout/orders` and other money-moving calls send an `Idempotency-Key`; generate one per attempt and reuse it on a network retry.
- **Performance:** no React component per seat, cache Konva layers, lazy-load Three.js and Konva as separate chunks, and measure FPS at 5,000 seats where a ticket asks for it.
- **Accessibility and layout:** semantic HTML, focus rings, aria labels, keyboard support, responsive from 360 px to 1440 px, light and dark themes.
- **Tests:** component tests with Vitest and Testing Library for forms, reducers, countdowns and error paths; Playwright specs are owned by UTB-20.

## 14. Agent delivery workflow (branch, push, CI, PR, next task)

This is the loop an agent runs for every ticket. It applies to backend and frontend tickets.

### 14.1 Start

1. Read this file and the Jira ticket. Check the ticket's **Needs** line: every dependency must be merged to `main`, otherwise code against the mock or port named in the ticket (section 13 for the web) and say so in the PR.
2. `git fetch origin && git switch main && git pull --ff-only`.
3. Create the main feature branch from the latest `main`: `git switch -c <type>/UTB-<n>-<slug>` and push it with `git push -u origin <branch>`.

### 14.2 Sub-tasks (the multiple branches)

1. Split the ticket into logical sub-tasks (for example data layer, API, UI, tests, docs).
2. For each sub-task, branch off the main feature branch: `git switch -c <type>/UTB-<n>-<slug>--<sub-task>`.
3. Make small commits in the section 12 format: `<type>(<scope>): <description> [UTB-<n>]`.
4. Before leaving the sub-task, run the local gate: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm graphify`. All must pass. Never skip hooks (`--no-verify`).
5. Push the sub-branch. If CI runs on branch pushes, check it with `gh run list --branch <sub-branch> --limit 1` and `gh run watch <run-id> --exit-status`. Fix failures before continuing.
6. Merge the sub-branch into the main feature branch (`git switch <feature-branch> && git merge --no-ff <sub-branch>`), re-run the local gate, push the feature branch, then start the next sub-task.

### 14.3 Final checks and PR

1. Update the task README, parent READMEs, root README and root `CHANGELOG.md` (section 9).
2. Rebase the feature branch on the latest `main`, re-run the full local gate, and push. Use `git push --force-with-lease` only on your own feature branch, never on `main` or someone else's branch.
3. Write the PR body to a file using the section 12 template (summary, database and migration audit, seed data, proof of work with pasted command output, README and changelog updates, UTB and KAN keys).
4. Open the PR with the GitHub CLI:

   ```
   gh pr create --base main --head <feature-branch> \
     --title "<type>: [UTB-<n>] <Ticket Summary>" \
     --body-file <pr-body-file> \
     --reviewer <another-member>
   ```

   The reviewer must be a different member from the author (CODEOWNERS applies).

5. Watch CI: `gh pr checks --watch`. If a check fails, read it with `gh run view <run-id> --log-failed`, fix on the feature branch, push, and watch again. After 3 failed attempts on the same check, stop and report the failure and your diagnosis instead of looping.
6. When all required checks are green, the PR is ready for human review. Paste the PR URL in your summary.

### 14.4 Moving on

- **Never merge a PR.** Do not run `gh pr merge`, do not use the merge button or auto-merge (`--auto`), and do not enable auto-merge on the repo. Merging is done by a human after approval (squash merge only).
- **Never apply a DB migration.** The PR contains the migration file and its tests; a human runs it against real databases after merge.
- After the PR is open and green, pick the next ticket whose **Needs** are already merged to `main`, and start again from 14.1 on a fresh branch from `main`.
- If the next ticket depends on your unmerged PR, do not stack on it. Either work on another independent ticket, or code against the mock or port and rebase after the dependency is merged.
- Stop and ask when: CI is red after 3 attempts, a contract change is needed (contract-only PR first, section 5), two documents disagree, or a ticket needs a file you do not own.

### 14.5 Parallel agents

Run several agents at the same time only when all of these hold:

- Each agent works on a different ticket, with every **Needs** already merged (or mocked), and in different owned folders (section 3). Two agents never work on the same ticket or the same feature folder.
- Each agent uses its own **git worktree** and its own branch so working directories never collide: `git worktree add ../utb-<n> -b <type>/UTB-<n>-<slug> origin/main`. Remove it after the PR is open: `git worktree remove ../utb-<n>`.
- Shared files follow section 10 (additive edits only, one export line in `packages/contracts/src/index.ts`, one line in the route table, `CHANGELOG.md` additions only). If a parallel PR causes a conflict on these, rebase and re-run `pnpm i` for lockfile conflicts (take `main`'s `pnpm-lock.yaml`).
- Use at most 3 agents at once, one per member's owned area, and keep each PR under about 400 changed lines.
- Each agent follows 14.1 to 14.4 on its own and reports its PR URL when done.

### 14.6 Safety

- Never push to `main`, never rewrite shared history, never force-push someone else's branch.
- Use the existing `gh` login. Never print, commit or paste tokens or credentials, and never invent them (section 11).
- Never disable or edit CI checks or branch protection to get a green result. A red check is fixed or reported, not bypassed.
- Never run `pnpm db:migrate` or `pnpm db:revert` against a persistent or shared database, and never point the agent's environment at the OCI, staging or any shared database. Integration tests use disposable Testcontainers or the CI service containers only.
- Never run `gh pr merge`, never enable auto-merge, and never approve your own PR.
