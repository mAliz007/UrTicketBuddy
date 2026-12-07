# Organizer Account & Gate Staff (`apps/web/src/features/organizer-account`)

Organizer onboarding and tenant gate-staff management UI (`UTB-26` / `KAN-29`).

- `OrganizerOnboardingPage.tsx`: Become-an-organizer application form (`POST /api/v1/organizer/applications`) plus `PENDING`, `APPROVED`, and `REJECTED` states.
- `GateStaffPage.tsx`: List, provision (`POST /api/v1/organizer/gate-staff`), and disable tenant-scoped `GATE_STAFF` scanner accounts.
