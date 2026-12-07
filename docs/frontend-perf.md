# Frontend Performance & Bundle Report (`UTB-20` / `KAN-23`)

## Code Splitting & Lazy Chunks

Heavy visualization dependencies are isolated into lazy-loaded chunks via `React.lazy` so initial page paint stays lightweight:

- **Three.js Showcase (`HeroStageCanvas`):** Separate lazy chunk (`~131 kB` gzipped), bypassed automatically under `prefers-reduced-motion` or missing WebGL.
- **Konva Venue Builder (`VenueBuilderCanvas`) & Seat Map (`SeatMapCanvas`):** Separate lazy chunks using a **single Konva `Shape` `sceneFunc` canvas pass** (zero React component-per-seat overhead).
- **Recharts Analytics (`OrganizerAnalyticsPage`):** Loaded only on `/organizer/analytics/:eventId`.

## High-Density Seat Generation Benchmark

- **5,000 seats (50 rows × 100 columns via `@urticketbuddy/venue-engine`):** Verified in `apps/web/src/features/organizer-builder/builder.spec.ts` well under `< 1,000 ms` generation time and rendered in a single Konva canvas pass (targeting 60 FPS pan/zoom; level-of-detail switches to section polygons below 60% zoom on customer maps).

## Accessibility & Responsive Baseline

- Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`, `role="combobox"`, `role="listbox"`, `role="alert"`, `aria-live="assertive"`).
- Keyboard navigation and focus rings across all forms, modals, FAQ accordions, and search suggestions.
- Responsive layouts tested from `360px` mobile to `1440px` desktop with light/dark theme tokens.
