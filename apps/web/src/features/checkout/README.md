# Checkout UI (`apps/web/src/features/checkout`)

Customer checkout flow (`UTB-28` / `KAN-31`).

- `CheckoutPage.tsx`: Cart review with live server `expiresAt` hold countdown, minor-unit totals, provider selection (FakeProvider / Stripe test mode / Safepay), retry-safe `Idempotency-Key` header on `POST /api/v1/orders/checkout`, `HOLD_EXPIRED` redirect, and order confirmation screen linking to `/wallet`.
