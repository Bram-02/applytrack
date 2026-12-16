import { rateLimit } from "express-rate-limit";
import { config } from "../config";
import { authAttempts } from "../lib/metrics";

/**
 * Slows down password guessing: limited attempts per IP per 15 minutes.
 * Each call creates its own in-memory counter (one per app instance).
 */
export function authRateLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.AUTH_RATE_LIMIT,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res) => {
      authAttempts.inc({ action: req.path.endsWith("register") ? "register" : "login", result: "rate_limited" });
      res.status(429).json({
        error: { message: "Too many attempts. Try again in a few minutes." },
      });
    },
  });
}
