import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import { config } from "./config";
import { errorHandler, notFound } from "./middleware/error";
import { metricsHandler, metricsMiddleware } from "./middleware/metrics";
import { requestLogger } from "./middleware/request-logger";
import { applicationRouter, type ApplicationDeps } from "./modules/applications/application.routes";
import { authRouter, type AuthDeps } from "./modules/auth/auth.routes";
import { healthRouter, type HealthDeps } from "./routes/health";

/** External dependencies are injected so tests can replace them. */
export type AppDeps = HealthDeps & AuthDeps & ApplicationDeps;

/**
 * Builds the Express app without starting a server,
 * so tests can call it directly with Supertest.
 */
export function createApp(deps: AppDeps): Express {
  const app = express();

  // Behind Nginx, read the client IP from X-Forwarded-For (needed for rate limiting and logs)
  app.set("trust proxy", config.TRUST_PROXY);

  app.use(requestLogger);
  app.use(metricsMiddleware);
  app.use(helmet());
  app.use(cors({ origin: config.CORS_ORIGIN }));
  app.use(express.json({ limit: "100kb" }));

  // API responses are per-user data: never let a CDN (e.g. Vercel rewrites) or browser cache them
  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  app.get("/metrics", metricsHandler);
  app.use("/api/health", healthRouter(deps));
  app.use("/api/auth", authRouter(deps));
  app.use("/api/applications", applicationRouter(deps));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
