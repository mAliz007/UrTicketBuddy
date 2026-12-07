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
  const logger = new Logger("WorkerBootstrap");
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

  const port = env.WORKER_PORT || 3002;
  await app.listen(port);
  logger.log(
    `Worker service running (health on port ${port} under /api/v1 and /health)`,
  );
}

bootstrap();
