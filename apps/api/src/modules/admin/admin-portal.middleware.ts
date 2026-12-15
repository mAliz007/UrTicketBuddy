import type { NextFunction, Request, Response } from "express";
import {
  ADMIN_PORTAL_CSS,
  ADMIN_PORTAL_HTML,
  ADMIN_PORTAL_JS,
} from "./admin-portal.assets";

/**
 * Serves the private Admin Console directly from the NestJS API process at:
 *   - GET /admin           (HTML shell)
 *   - GET /admin/portal.css (Stylesheet)
 *   - GET /admin/portal.js  (Client logic calling /api/v1/admin/*)
 *
 * Public Nginx (:80/:443) does NOT proxy `/admin` to `api:3000`, and in production
 * `api` binds strictly to `127.0.0.1:3000` (reachable only via SSH tunnel).
 */
export function adminPortalMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (req.method !== "GET" && req.method !== "HEAD") {
    next();
    return;
  }

  const pathname = req.path;

  if (
    pathname === "/backend/admin" ||
    pathname === "/backend/admin/" ||
    pathname === "/admin" ||
    pathname === "/admin/"
  ) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.status(200).send(ADMIN_PORTAL_HTML);
    return;
  }

  if (
    pathname === "/backend/admin/portal.css" ||
    pathname === "/admin/portal.css"
  ) {
    res.setHeader("Content-Type", "text/css; charset=utf-8");
    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.status(200).send(ADMIN_PORTAL_CSS);
    return;
  }

  if (
    pathname === "/backend/admin/portal.js" ||
    pathname === "/admin/portal.js"
  ) {
    res.setHeader("Content-Type", "application/javascript; charset=utf-8");
    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.status(200).send(ADMIN_PORTAL_JS);
    return;
  }

  next();
}
