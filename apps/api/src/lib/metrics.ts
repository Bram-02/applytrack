import client from "prom-client";

/**
 * One registry for the whole process. Prometheus scrapes it at GET /metrics.
 * Metric names follow Prometheus conventions (snake_case, unit suffix, _total for counters).
 */
export const registry = new client.Registry();
registry.setDefaultLabels({ service: "applytrack-api" });

// CPU, memory, event loop lag, GC, open handles...
client.collectDefaultMetrics({ register: registry });

export const httpRequestDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: ["method", "route", "status_code"] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [registry],
});

export const authAttempts = new client.Counter({
  name: "applytrack_auth_attempts_total",
  help: "Login and registration attempts by result",
  labelNames: ["action", "result"] as const,
  registers: [registry],
});

export const applicationsCreated = new client.Counter({
  name: "applytrack_applications_created_total",
  help: "Applications created",
  registers: [registry],
});

export const stageMoves = new client.Counter({
  name: "applytrack_stage_moves_total",
  help: "Applications moved to a stage",
  labelNames: ["to_status"] as const,
  registers: [registry],
});
