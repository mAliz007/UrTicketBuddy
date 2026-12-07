# Gate Scanner (`apps/web/src/features/gate`)

Mobile-first turnstile QR scanner (`UTB-14-WEB` / `KAN-38`).

- `GateScannerPage.tsx`: Uses `@zxing/browser` camera capture plus manual token input fallback, posts to `POST /api/v1/gate/scan`, renders `VALID`/`USED`/`INVALID`/`EXPIRED`/`WRONG_EVENT` states with haptic feedback, and displays `GET /api/v1/gate/metrics`.
