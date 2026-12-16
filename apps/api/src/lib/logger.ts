import pino from "pino";
import { config } from "../config";

/**
 * JSON logs, one line per event, ready for Docker / Loki / any log collector.
 * Secrets in headers are redacted before anything is written.
 */
export const logger = pino({
  level: config.LOG_LEVEL,
  base: { service: "applytrack-api" },
  redact: {
    paths: ["req.headers.authorization", "req.headers.cookie", 'res.headers["set-cookie"]'],
    censor: "[redacted]",
  },
});
