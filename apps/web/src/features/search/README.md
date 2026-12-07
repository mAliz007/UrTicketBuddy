# Search Feature (`apps/web/src/features/search`)

Public event search and typeahead autocomplete UI (`UTB-11` / `KAN-14` web part).

## Components & Hooks

- `searchApi.ts`: Typed TanStack Query hooks (`useSearchEvents`, `useSearchSuggestions`) and `useDebouncedValue`, backed by `GET /api/v1/search/events` and `GET /api/v1/search/suggest` (validated with schemas from `@urticketbuddy/contracts`).
- `SearchBar.tsx`: Accessible `role="combobox"` input with debounced suggestions and full keyboard navigation (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`).
- `SearchPage.tsx`: `/search` page with URL-synced filters (`q`, `city`, `category`, `from`, `to`, optional `lat`/`lng`/`radiusKm` geo filter, `sort`, and pagination). Works transparently whether responses come from Elasticsearch or `X-Search-Backend: postgres-fallback`.

## Tests

Run `pnpm --filter @urticketbuddy/web test` to execute `search.spec.tsx`.
