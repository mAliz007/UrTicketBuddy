# Organizer Venue Builder (`apps/web/src/features/organizer-builder`)

Parametric Konva venue layout builder (`UTB-10` / `KAN-13`).

- `builderStore.ts`: Immutable undo/redo command stack, JSON export/import via `parseLayout`/`serializeLayout`, and seat generation delegated strictly to `@urticketbuddy/venue-engine`.
- `VenueBuilderCanvas.tsx`: Lazy-loaded `react-konva` stage using a single custom `Shape` pass for 60 FPS rendering at 5,000+ seats, zoom/pan, stage focal point, table clusters, and grey obstruction polygons.
- `VenueBuilderPage.tsx`: Full builder workspace with toolbar, section property editor, pricing tier assignment, 422 inline validation display, and draft save mutation.
