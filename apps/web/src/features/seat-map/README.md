# Customer Seat Map (`apps/web/src/features/seat-map`)

Interactive customer seat selection and realtime hold cart (`UTB-12` / `KAN-15`).

- `seatMapReducer.ts`: Pure reducer for snapshot hydration, `requestAnimationFrame`-batched `seat:state` socket events, optimistic holds with `409` rollback, server `expiresAt` countdown, and `useSeatHoldCartStore` handoff to checkout.
- `SeatMapCanvas.tsx`: Lazy `react-konva` stage with level-of-detail switching (<60% section aggregates, ≥60% single-pass individual seats).
- `../events/EventDetailPage.tsx`: `/events/:eventId` page with live socket subscription, Google Maps lazy embed + directions fallback, and hold cart.
