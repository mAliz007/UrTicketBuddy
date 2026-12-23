import { z } from "zod";
import * as dotenv from "dotenv";
import * as path from "path";
import * as fs from "fs";

const parseBooleanEnv = (defaultValue: boolean) =>
  z.preprocess((val) => {
    if (val === undefined) return undefined;
    if (typeof val === "boolean") return val;
    if (typeof val === "string") {
      const normalized = val.trim().toLowerCase();
      if (normalized === "true" || normalized === "1") return true;
      if (normalized === "false" || normalized === "0" || normalized === "") {
        return false;
      }
    }
    return val;
  }, z.boolean().default(defaultValue));

const optionalNonEmptyString = z.preprocess(
  (val) => (typeof val === "string" && val.trim() === "" ? undefined : val),
  z.string().min(1).optional(),
);

export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),
    API_PORT: z.coerce.number().default(3000),
    REALTIME_PORT: z.coerce.number().default(3001),
    WORKER_PORT: z.coerce.number().default(3002),
    WEB_PORT: z.coerce.number().default(5173),

    // Database - Postgres (through PgBouncer 6432)
    POSTGRES_HOST: z.string().default("localhost"),
    POSTGRES_PORT: z.coerce.number().default(6432),
    POSTGRES_USER: z.string().default("postgres"),
    POSTGRES_PASSWORD: z.string().default("postgres"),
    POSTGRES_DB: z.string().default("urticketbuddy"),
    POSTGRES_DIRECT_PORT: z.coerce.number().default(5432),
    POSTGRES_SSL: parseBooleanEnv(false),

    // MongoDB
    MONGO_URI: z.string().default("mongodb://localhost:27017/urticketbuddy"),

    // Redis
    REDIS_HOST: z.string().default("localhost"),
    REDIS_PORT: z.coerce.number().default(6379),
    REDIS_PASSWORD: z.string().optional(),

    // Elasticsearch
    ELASTICSEARCH_NODE: z.string().default("http://localhost:9200"),
    ELASTICSEARCH_USERNAME: z.string().optional(),
    ELASTICSEARCH_PASSWORD: z.string().optional(),
    ELASTICSEARCH_API_KEY: z.string().optional(),
    ELASTICSEARCH_INDEX_ALIAS: z.string().default("events"),
    SEARCH_CB_FAILURE_THRESHOLD: z.coerce.number().int().min(1).default(3),
    SEARCH_CB_COOLDOWN_MS: z.coerce.number().int().min(100).default(30000),

    // Secrets & Auth
    JWT_SECRET: z
      .string()
      .min(16)
      .default("development-jwt-secret-min-16-characters"),
    JWT_EXPIRES_IN: z.string().default("15m"),
    JWT_REFRESH_SECRET: z
      .string()
      .min(16)
      .default("development-jwt-refresh-secret-min-16"),
    JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
    MASTER_TICKET_SECRET: z
      .string()
      .min(32)
      .default("dev-master-ticket-secret-32-chars-long-key"),

    // Payment Providers
    STRIPE_SECRET_KEY: z.string().optional(),
    SAFEPAY_API_KEY: z.string().optional(),

    // Object Storage & CDN Caching
    STORAGE_PROVIDER: z.enum(["s3", "oci", "local"]).default("local"),
    S3_BUCKET: z.string().default("urticketbuddy-media"),
    S3_REGION: z.string().default("us-east-1"),
    S3_ENDPOINT: z.string().optional(),
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),
    S3_FORCE_PATH_STYLE: parseBooleanEnv(true),
    CDN_BASE_URL: z.string().default("http://localhost:3000/media"),

    // CORS Allowed Origins (comma-separated origins)
    CORS_ORIGINS: z
      .string()
      .default("http://localhost:5173,http://localhost:3000"),

    // Observability & OpenTelemetry (UTB-37)
    OTEL_ENABLED: parseBooleanEnv(false),
    OTEL_EXPORTER_OTLP_ENDPOINT: z
      .string()
      .url()
      .default("http://127.0.0.1:4318"),
    OTEL_SERVICE_NAME: optionalNonEmptyString,
    OTEL_SERVICE_NAMESPACE: z.string().min(1).default("urticketbuddy"),
    OTEL_TRACES_SAMPLER_ARG: z.coerce.number().min(0).max(1).default(1),
    LOG_JSON: parseBooleanEnv(false),
  })
  .refine(
    (data) => {
      if (data.NODE_ENV === "production") {
        return (
          data.MASTER_TICKET_SECRET !==
          "dev-master-ticket-secret-32-chars-long-key"
        );
      }
      return true;
    },
    {
      message:
        "Production deployment must set a unique, non-default MASTER_TICKET_SECRET in environment",
      path: ["MASTER_TICKET_SECRET"],
    },
  )
  .refine(
    (data) => {
      if (data.NODE_ENV === "production") {
        return data.JWT_SECRET !== "development-jwt-secret-min-16-characters";
      }
      return true;
    },
    {
      message:
        "Production deployment must set a unique, non-default JWT_SECRET in environment",
      path: ["JWT_SECRET"],
    },
  )
  .refine(
    (data) => {
      if (data.NODE_ENV === "production") {
        return (
          data.JWT_REFRESH_SECRET !== "development-jwt-refresh-secret-min-16"
        );
      }
      return true;
    },
    {
      message:
        "Production deployment must set a unique, non-default JWT_REFRESH_SECRET in environment",
      path: ["JWT_REFRESH_SECRET"],
    },
  );

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | null = null;

export function loadEnv(overridePath?: string): Env {
  if (cachedEnv) {
    return cachedEnv;
  }

  let envFile = overridePath;
  if (!envFile) {
    const cwdEnv = path.resolve(process.cwd(), ".env");
    const rootEnv = path.resolve(__dirname, "../../../.env");
    if (fs.existsSync(cwdEnv)) {
      envFile = cwdEnv;
    } else if (fs.existsSync(rootEnv)) {
      envFile = rootEnv;
    } else {
      envFile = cwdEnv;
    }
  }

  dotenv.config({ path: envFile });

  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const errorDetails = JSON.stringify(result.error.format(), null, 2);
    throw new Error(`Environment validation failed:\n${errorDetails}`);
  }

  cachedEnv = result.data;
  return cachedEnv;
}
