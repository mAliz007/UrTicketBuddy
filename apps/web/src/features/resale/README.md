# Capped P2P Resale Marketplace (`apps/web/src/features/resale`)

Secondary resale UI enforcing the 110% face-value cap (`UTB-15-WEB` / `KAN-39`).

- `ListResaleModal.tsx`: Modal triggered from Wallet for `ISSUED` tickets using `maxResalePrice(faceValueMinor)` from `@urticketbuddy/contracts`.
- `ResaleMarketplacePage.tsx`: Public/customer browse by event, seller withdraw control, and buyer purchase flow handling `409` lost-race conflicts.
