import { telemetry } from "./telemetry";
import { randomUUID } from "crypto";
import { NestFactory } from "@nestjs/core";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { NestExpressApplication } from "@nestjs/platform-express";
import type { Request, Response, NextFunction } from "express";
import { AppModule } from "./app.module";
import { loadEnv } from "@urticketbuddy/config";
import { Logger } from "@nestjs/common";
import { GlobalHttpExceptionFilter } from "./common/filters/http-exception.filter";
import { LogRedactionInterceptor } from "./common/interceptors/log-redaction.interceptor";
import { OtelNestLogger } from "./common/telemetry/otel-logger";
import { adminPortalMiddleware } from "./modules/admin/admin-portal.middleware";

async function bootstrap() {
  const env = loadEnv();
  const appLogger = new OtelNestLogger(telemetry.serviceName, {
    json: telemetry.logJson,
    otelEnabled: telemetry.enabled,
  });
  const logger = new Logger("ApiBootstrap");
  const httpLogger = new Logger("HTTP");
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: appLogger,
  });

  app.enableShutdownHooks();

  // Assign or propagate correlation X-Request-Id header and log HTTP requests
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    const incomingId = req.headers["x-request-id"];
    const requestId =
      typeof incomingId === "string" && incomingId.trim().length > 0
        ? incomingId.trim()
        : randomUUID();
    req.headers["x-request-id"] = requestId;
    res.setHeader("X-Request-Id", requestId);
    res.on("finish", () => {
      const durationMs = Date.now() - start;
      const line = `[${requestId}] ${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs}ms`;
      if (res.statusCode >= 500) {
        httpLogger.error(line);
      } else if (res.statusCode >= 400) {
        httpLogger.warn(line);
      } else {
        httpLogger.log(line);
      }
    });
    next();
  });

  // Security HTTP Headers with Helmet (allow cross-origin API reads for SPA)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  // Strict Request Body Limit (100kb)
  app.useBodyParser("json", { limit: "100kb" });
  app.useBodyParser("urlencoded", { extended: true, limit: "100kb" });

  app.use(cookieParser());

  // Global exception filter and log redaction interceptor
  app.useGlobalFilters(new GlobalHttpExceptionFilter());
  app.useGlobalInterceptors(new LogRedactionInterceptor());

  // Serve private backend Admin Console at http://localhost:3000/admin (not proxied by public Nginx)
  app.use(adminPortalMiddleware);

  // Allow root /health and /media to resolve under global prefix /api/v1
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (req.url === "/health" || req.url === "/health/") {
      req.url = "/api/v1/health";
    } else if (req.url.startsWith("/media/")) {
      req.url = `/api/v1${req.url}`;
    }
    next();
  });

  app.setGlobalPrefix("api/v1");

  // Strict CORS allowlist loaded from environment config (CORS_ORIGINS) + same-origin behind reverse proxy
  const allowedOrigins = (env.CORS_ORIGINS || "")
    .split(",")
    .map((s: string) => s.trim())
    .filter(Boolean);

  app.enableCors((req: Request, callback) => {
    const origin = req.headers.origin;
    const forwardedHost = req.headers["x-forwarded-host"];
    const requestHost =
      (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) ||
      req.headers.host;

    let isSameOrigin = false;
    if (origin && requestHost) {
      try {
        isSameOrigin = new URL(origin).host === requestHost;
      } catch {
        isSameOrigin = false;
      }
    }

    const isLocalhost =
      Boolean(origin) &&
      env.NODE_ENV !== "production" &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin!);

    const isAllowed =
      !origin || isSameOrigin || allowedOrigins.includes(origin) || isLocalhost;

    callback(null, {
      origin: isAllowed,
      methods: "GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS",
      credentials: true,
      allowedHeaders: [
        "Origin",
        "X-Requested-With",
        "Content-Type",
        "Accept",
        "Authorization",
        "Idempotency-Key",
        "X-Refresh-Token",
        "X-XSRF-TOKEN",
        "X-CSRF-TOKEN",
        "x-request-id",
      ],
      exposedHeaders: ["Date", "X-Request-Id"],
    });
  });

  const port = env.API_PORT || 3000;
  await app.listen(port);
  logger.log(
    `API application running on port ${port} under prefix /api/v1 and /health`,
  );
}

bootstrap();
