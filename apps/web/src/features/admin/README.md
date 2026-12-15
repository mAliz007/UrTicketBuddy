# Admin Dashboard & Organizer Analytics (`apps/web/src/features/admin`)

Admin moderation console and organizer analytics UI (`UTB-16-WEB` / `KAN-40`).

- `AdminDashboardPage.tsx`: Component harness retained for unit tests (`admin-analytics.spec.tsx`); in live deployments the Admin Moderation & Audit Console is omitted from `apps/web` routes and served exclusively by the private NestJS backend at `http://localhost:3000/admin` (`127.0.0.1:3000` via SSH tunnel in production).
- `OrganizerAnalyticsPage.tsx`: Recharts 5-minute entry velocity bar chart, revenue/occupancy/hold-dropoff/resale KPIs, empty chart state, and 403 tenant isolation.
