# Marketing Feature (`apps/web/src/features/marketing`)

Owned by **Member B**.

## Deliverables (`UTB-6`)

- `HomePage.tsx`: Hero section with lazy-loaded plain `three` arena showcase (`HeroShowcase.tsx` + `HeroStageCanvas.tsx`) and static fallback (`HeroStaticFallback.tsx`) for `prefers-reduced-motion` / WebGL unavailable.
- `useFeaturedEvents.ts`: Typed hook returning `SearchEventItem[]` (switched to live API in `UTB-27`).
- `AboutPage.tsx`, `FaqPage.tsx` (accessible accordion), and `PartnerLandingPage.tsx`.
