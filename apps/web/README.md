# @urticketbuddy/web

Frontend single-page application for the UrTicketBuddy high-concurrency event ticketing platform.

## Tech Stack

- **Framework**: React 18
- **Build Tool**: Vite
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Canvas / Parametric Venue Builder**: Konva (`react-konva`)

---

## Ports & Endpoints

| Environment         | Host Port | Routing / Access                                                     |
| :------------------ | :-------- | :------------------------------------------------------------------- |
| **Local Dev**       | `5173`    | [http://localhost:5173](http://localhost:5173) (Vite HMR)            |
| **Local Proxy**     | `80`      | [http://localhost:80](http://localhost:80) (via Nginx edge proxy)    |
| **Live Production** | `80`      | [http://129.221.182.252/](http://129.221.182.252/) (OCI Always Free) |

---

## Production Containerization & Routing

The web application is containerized using a two-stage Alpine Dockerfile ([`apps/web/Dockerfile`](Dockerfile)):

1. **Build Stage (`node:22-alpine`)**:
   - Compiles static assets using `pnpm --filter @urticketbuddy/web build`.
   - Output bundle is placed into `apps/web/dist/`.

2. **Runner Stage (`nginx:alpine`)**:
   - Static HTML, JS, and CSS assets are copied to `/usr/share/nginx/html`.
   - Nginx is configured with SPA client-side fallback routing:
     ```nginx
     location / {
         try_files $uri $uri/ /index.html;
     }
     ```
   - In production orchestration ([`docker-compose.prod.yml`](../../docker-compose.prod.yml)), the `web` container runs on internal port 80 and is served at `/` through the edge reverse proxy.

---

## Directory Structure

- `src/features/<feature>`: Feature modules (see [`src/features/README.md`](src/features/README.md), including [`auth`](src/features/auth/README.md), [`marketing`](src/features/marketing/README.md), [`events`](src/features/events/README.md), [`search`](src/features/search/README.md))
- `src/components/ui`: Accessible design-system component kit (`Button`, `Input`, `Select`, `Modal`, `Toast`, `Skeleton`, `Table`, `Badge`, `Spinner`, `ErrorBoundary`)
- `src/layouts`: Route-group shells (`PublicLayout`, `CustomerLayout`, `OrganizerLayout`, `GateLayout`, `AdminLayout`)
- `src/routes`: Lazy-loaded route tables per group (`public`, `customer`, `organizer`, `gate`, `admin`) + 404
- `src/lib`: Zod-validated `env.ts`, `endpoints.ts`, `api.ts` (401 cookie-refresh retry + error envelope parser), `auth.ts`, `socket.ts`, `query.ts`, `format.ts`
- `src/stores`: Client-only Zustand stores (see [`src/stores/README.md`](src/stores/README.md))
- `src/mocks`: Typed MSW handlers for browser (`VITE_USE_MOCKS=true`) and Vitest (`setupServer`)

## Commands

- `pnpm --filter @urticketbuddy/web dev` — Start Vite dev server on port 5173
- `pnpm --filter @urticketbuddy/web lint` — Run ESLint
- `pnpm --filter @urticketbuddy/web typecheck` — Run `tsc --noEmit`
- `pnpm --filter @urticketbuddy/web test` — Run Vitest + Testing Library unit tests
- `pnpm --filter @urticketbuddy/web build` — Build production bundle into `dist/`
