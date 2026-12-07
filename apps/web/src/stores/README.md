# Client Stores (`apps/web/src/stores`)

Client-only UI state lives here using **Zustand**.

Rules:

- Never store server state here — use **TanStack Query** (`src/lib/query.ts`).
- Never persist auth tokens or QR payloads to `localStorage` or `sessionStorage`.
- Keep stores small and feature-scoped (e.g. `uiStore.ts` for theme and layout drawers).
