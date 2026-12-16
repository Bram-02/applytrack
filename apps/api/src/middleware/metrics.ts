import type { RequestHandler } from "express";
import { httpRequestDuration, registry } from "../lib/metrics";

/**
 * Times every request. The route label is the route pattern ("/api/applications/:id"),
 * never the raw URL, so ids do not create a new time series each.
 */
export const metricsMiddleware: RequestHandler = (req, res, next) => {
  const stopTimer = httpRequestDuration.startTimer();
  res.on("finish", () => {
    const route = req.route ? `${req.baseUrl}${req.route.path}` : "unmatched";
    stopTimer({ method: req.method, route, status_code: String(res.statusCode) });
  });
  next();
};

/** Prometheus scrape endpoint. Kept outside /api so the public Nginx proxy never exposes it. */
export const metricsHandler: RequestHandler = async (_req, res) => {
  res.set("Content-Type", registry.contentType);
  res.send(await registry.metrics());
};
