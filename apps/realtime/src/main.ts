import { telemetry } from "./telemetry";
import { NestFactory } from "@nestjs/core";
import type { Request, Response, NextFunction } from "express";
import { AppModule } from "./app.module";
import { loadEnv } from "@urticketbuddy/config";
import { Logger } from "@nestjs/common";
import { OtelNestLogger } from "./otel-logger";

async function bootstrap() {
  const env = loadEnv();
  const appLogger = new OtelNestLogger(telemetry.serviceName, {
    json: telemetry.logJson,
    otelEnabled: telemetry.enabled,
  });
  const logger = new Logger("RealtimeBootstrap");
  const app = await NestFactory.create(AppModule, {
    logger: appLogger,
  });

  app.enableShutdownHooks();

  // Allow root /health to resolve to /api/v1/health
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (req.url === "/health" || req.url === "/health/") {
      req.url = "/api/v1/health";
    }
    next();
  });

  app.setGlobalPrefix("api/v1");
  app.enableCors();

  const port = env.REALTIME_PORT || 3001;
  await app.listen(port);
  logger.log(
    `Realtime service running on port ${port} under prefix /api/v1 and /health`,
  );
}

bootstrap();
