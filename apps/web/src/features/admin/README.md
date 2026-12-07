# Admin Dashboard & Organizer Analytics (`apps/web/src/features/admin`)

Admin moderation console and organizer analytics UI (`UTB-16-WEB` / `KAN-40`).

- `AdminDashboardPage.tsx`: Commission rate settings (`0–50%`), organizer approve/reject, order fraud flagging, ticket revocation with confirmation modal, user suspension, and paginated append-only audit log viewer.
- `OrganizerAnalyticsPage.tsx`: Recharts 5-minute entry velocity bar chart, revenue/occupancy/hold-dropoff/resale KPIs, empty chart state, and 403 tenant isolation.
