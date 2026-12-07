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

async function bootstrap() {
  const env = loadEnv();
  const appLogger = new OtelNestLogger(telemetry.serviceName, {
    json: telemetry.logJson,
    otelEnabled: telemetry.enabled,
  });
  const logger = new Logger("ApiBootstrap");
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: appLogger,
  });

  app.enableShutdownHooks();

  // Assign or propagate correlation X-Request-Id header
  app.use((req: Request, res: Response, next: NextFunction) => {
    const incomingId = req.headers["x-request-id"];
    const requestId =
      typeof incomingId === "string" && incomingId.trim().length > 0
        ? incomingId.trim()
        : randomUUID();
    req.headers["x-request-id"] = requestId;
    res.setHeader("X-Request-Id", requestId);
    next();
  });

  // Security HTTP Headers with Helmet
  app.use(helmet());

  // Strict Request Body Limit (100kb)
  app.useBodyParser("json", { limit: "100kb" });
  app.useBodyParser("urlencoded", { extended: true, limit: "100kb" });

  app.use(cookieParser());

  // Global exception filter and log redaction interceptor
  app.useGlobalFilters(new GlobalHttpExceptionFilter());
  app.useGlobalInterceptors(new LogRedactionInterceptor());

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

  // Strict CORS allowlist loaded from environment config (CORS_ORIGINS)
  const allowedOrigins = (env.CORS_ORIGINS || "")
    .split(",")
    .map((s: string) => s.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Allow non-browser requests (mobile apps, server-to-server, curl)
      if (!origin) {
        return callback(null, true);
      }
      const isLocalhost =
        env.NODE_ENV !== "production" &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

      if (allowedOrigins.includes(origin) || isLocalhost) {
        return callback(null, true);
      }
      return callback(
        new Error(`CORS policy violation: Origin '${origin}' is not allowed`),
        false,
      );
    },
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
      "x-request-id",
    ],
  });

  const port = env.API_PORT || 3000;
  await app.listen(port);
  logger.log(
    `API application running on port ${port} under prefix /api/v1 and /health`,
  );
}

bootstrap();
