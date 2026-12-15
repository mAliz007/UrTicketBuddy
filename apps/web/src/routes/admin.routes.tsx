import type { RouteObject } from "react-router-dom";

/**
 * The Admin Moderation & Audit Console is served exclusively by the private NestJS
 * backend at `http://localhost:3000/admin` (bound to `127.0.0.1:3000` in production,
 * never proxied by public Nginx and omitted from the public React SPA bundle).
 */
export const adminRoutes: RouteObject[] = [];
