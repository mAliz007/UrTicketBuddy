# Ticket Wallet (`apps/web/src/features/wallet`)

Customer ticket wallet with 30-second rotating dynamic QR codes (`UTB-14-WEB` / `KAN-38`).

- `qrWindow.ts`: Server-aligned `floor(unixSeconds / 30)` window calculator.
- `DynamicQrCard.tsx`: Fetches `GET /api/v1/tickets/:ticketId/dynamic-qr` on each window transition and renders with `qrcode.react` without persisting or logging payloads.
- `WalletPage.tsx`: Displays user tickets from `GET /api/v1/users/me/tickets` with status badges and expandable QR passes.
