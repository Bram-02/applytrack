import "dotenv/config";
import { z } from "zod";

// Used only when JWT_SECRET is not set outside production (local dev and tests).
const DEV_JWT_SECRET = "dev-only-insecure-jwt-secret-do-not-use-in-production";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    // Comma-separated list of allowed origins, e.g. "http://localhost:5173,https://applytrack.app"
    CORS_ORIGIN: z
      .string()
      .default("http://localhost:5173")
      .transform((value) =>
        value
          .split(",")
          .map((origin) => origin.trim())
          .filter(Boolean),
      ),
    JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters").optional(),
    // Any value accepted by jsonwebtoken, e.g. "15m", "1d", "7d"
    JWT_EXPIRES_IN: z.string().default("1d"),
    BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
    // Number of reverse proxies in front of the API (Nginx = 1), so client IPs are read correctly
    TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
    // Login / register attempts allowed per IP in a 15-minute window
    AUTH_RATE_LIMIT: z.coerce.number().int().min(1).default(20),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production" && !env.JWT_SECRET) {
      ctx.addIssue({
        code: "custom",
        path: ["JWT_SECRET"],
        message: "JWT_SECRET is required in production",
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const config = {
  ...parsed.data,
  JWT_SECRET: parsed.data.JWT_SECRET ?? DEV_JWT_SECRET,
};
export type Config = typeof config;
