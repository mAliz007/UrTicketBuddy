import { z } from "zod";

const WebEnvSchema = z.object({
  VITE_API_BASE_URL: z.string().url().default("http://localhost:3000/api/v1"),
  VITE_REALTIME_URL: z.string().url().default("http://localhost:3001"),
  VITE_USE_MOCKS: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  VITE_GOOGLE_MAPS_KEY: z.string().optional().default(""),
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
