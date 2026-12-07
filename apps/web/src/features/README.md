# Frontend Features (`apps/web/src/features`)

Each feature lives in its own folder under `src/features/<feature>` and registers its routes in the corresponding route group under `src/routes/`.

## Ownership (mirrors `CODEOWNERS` / `AGENTS.md`)

- **Member A**: `auth`, `admin`, `search`
- **Member B**: `marketing`, `events`, `seat-map`, `organizer-builder`, `organizer-events`, `organizer-account`, `account`, `checkout` (UI; Member C reviews payment contracts)
- **Member C**: `wallet`, `gate`, `resale`

## Conventions

- Contracts, zod schemas, enums, error codes, and socket payloads come only from `@urticketbuddy/contracts`.
- Seat geometry comes only from `@urticketbuddy/venue-engine`.
- API paths and Socket.io event names live in `src/lib/endpoints.ts`.
- Never store tokens in `localStorage` or log tokens/QR payloads.
