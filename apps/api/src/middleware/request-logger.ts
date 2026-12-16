import { randomUUID } from "node:crypto";
import { pinoHttp } from "pino-http";
import { logger } from "../lib/logger";

/**
 * Logs every request with its duration and status, and gives it an id.
 * An incoming X-Request-Id is reused (e.g. from a proxy), otherwise one is generated;
 * the id is sent back so a user-reported error can be found in the logs.
 */
export const requestLogger = pinoHttp({
  logger,
  genReqId(req, res) {
    const incoming = req.headers["x-request-id"];
    const id = typeof incoming === "string" && /^[\w-]{1,64}$/.test(incoming) ? incoming : randomUUID();
    res.setHeader("X-Request-Id", id);
    return id;
  },
  customLogLevel(_req, res, err) {
    if (err || res.statusCode >= 500) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
  // Health checks and Prometheus scrapes run every few seconds; logging them would drown everything else
  autoLogging: {
    ignore: (req) => (req.url?.startsWith("/api/health") || req.url === "/metrics") ?? false,
  },
  serializers: {
    req: (req) => ({ id: req.id, method: req.method, url: req.url }),
    res: (res) => ({ statusCode: res.statusCode }),
  },
});
