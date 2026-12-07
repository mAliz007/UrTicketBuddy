# Auth Feature (`apps/web/src/features/auth`)

Owned by **Member A**.

## Deliverables (`UTB-3` Web Auth)

- `LoginPage.tsx`: Zod-validated login form (`LoginRequestSchema`), `429` throttling message, Google OAuth entry link.
- `RegisterPage.tsx`: Zod-validated customer registration (`RegisterRequestSchema`, strictly no `role` field).
- `OAuthCallbackPage.tsx`: Hydrates session from the HttpOnly refresh cookie after Google OAuth redirect.
- `ProtectedRoute.tsx` & `ForbiddenPage.tsx`: Role-gated route wrapper (`ADMIN`, `ORGANIZER`, `GATE_STAFF`, `CUSTOMER`, `ATTENDEE`) with `/login` redirect and `403` screen.
