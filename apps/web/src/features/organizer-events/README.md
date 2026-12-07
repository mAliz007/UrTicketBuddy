# Organizer Events (`apps/web/src/features/organizer-events`)

Organizer event lifecycle management UI (`UTB-24` / `KAN-27`).

- `OrganizerEventsPage.tsx`: Status-filtered "My Events" list with availability summary, Zod-validated draft event creation form, publish confirmation modal with `409 STRUCTURE_LOCKED` handling, cancel flow, and 403 tenant isolation state.
