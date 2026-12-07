# End-to-End Tests (`apps/web/e2e`)

Playwright E2E configuration and full-funnel scenario specifications (`UTB-20` / `KAN-23`).

## Running Locally

```bash
docker compose up -d
pnpm --filter @urticketbuddy/web dev
E2E_BASE_URL=http://localhost:5173 npx playwright test --config=apps/web/e2e/playwright.config.ts
```
