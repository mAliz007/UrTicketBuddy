import { z } from "zod";

const isProdBundle =
  typeof import.meta !== "undefined" && Boolean(import.meta.env?.PROD);

const apiBaseUrlSchema = z
  .string()
  .refine(
    (v) => v.startsWith("/") || /^https?:\/\/.+/.test(v),
    "VITE_API_BASE_URL must be an http(s) URL or a root-relative path starting with /",
  );

const realtimeUrlSchema = z
  .string()
  .refine(
    (v) => v === "" || v.startsWith("/") || /^https?:\/\/.+/.test(v),
    "VITE_REALTIME_URL must be empty (same-origin), a relative path, or an http(s) URL",
  );

const WebEnvSchema = z.object({
  VITE_API_BASE_URL: apiBaseUrlSchema.default(
    isProdBundle ? "/api/v1" : "http://localhost:3000/api/v1",
  ),
  VITE_REALTIME_URL: realtimeUrlSchema.default(
    isProdBundle ? "" : "http://localhost:3001",
  ),
  VITE_USE_MOCKS: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  VITE_GOOGLE_MAPS_KEY: z.string().optional().default(""),
  VITE_GOOGLE_OAUTH_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  VITE_PAYMENT_PROVIDER: z.enum(["fake", "stripe", "safepay"]).default("fake"),
});

export type WebEnv = z.infer<typeof WebEnvSchema>;

function parseWebEnv(): WebEnv {
  const raw =
    typeof import.meta !== "undefined" && import.meta.env
      ? import.meta.env
      : {};
  const parsed = WebEnvSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      `Invalid web environment configuration: ${parsed.error.message}`,
    );
  }
  return parsed.data;
}

export const env: WebEnv = parseWebEnv();
