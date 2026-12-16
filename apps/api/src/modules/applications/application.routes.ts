import { Router } from "express";
import { applicationsCreated, stageMoves } from "../../lib/metrics";
import { requireAuth } from "../../middleware/require-auth";
import { HttpError } from "../../utils/http-error";
import type { ApplicationRepository } from "./application.repository";
import {
  changeStatusSchema,
  createApplicationSchema,
  listApplicationsQuerySchema,
  statsQuerySchema,
  updateApplicationSchema,
} from "./application.schemas";
import { computeStats } from "./application.stats";
import type { ApplicationRecord } from "./application.types";

export type ApplicationDeps = {
  applications: ApplicationRepository;
};

/** The owner is implied by the token, so userId is not sent back. */
export function toApplicationResponse(app: ApplicationRecord) {
  const { userId: _userId, ...rest } = app;
  return rest;
}

function notFound(): never {
  throw new HttpError(404, "Application not found");
}

export function applicationRouter({ applications }: ApplicationDeps): Router {
  const router = Router();
  router.use(requireAuth);

  router.get("/", async (req, res) => {
    const query = listApplicationsQuerySchema.parse(req.query);
    const { items, total } = await applications.list(req.userId!, query);

    res.json({
      items: items.map(toApplicationResponse),
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
    });
  });

  router.post("/", async (req, res) => {
    const input = createApplicationSchema.parse(req.body);
    const app = await applications.create(req.userId!, input);
    applicationsCreated.inc();

    res.status(201).location(`/api/applications/${app.id}`).json({
      application: toApplicationResponse(app),
    });
  });

  // Dashboard numbers. Registered before "/:id" so "stats" is not read as an id.
  router.get("/stats", async (req, res) => {
    const { days } = statsQuerySchema.parse(req.query);
    const now = new Date();
    const until = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    const [counts, upcoming] = await Promise.all([
      applications.countByStatus(req.userId!),
      applications.upcomingDeadlines(req.userId!, now, until, 10),
    ]);

    res.json({ days, ...computeStats(counts, upcoming, now) });
  });

  router.get("/:id", async (req, res) => {
    const app = (await applications.findById(req.userId!, req.params.id)) ?? notFound();
    res.json({ application: toApplicationResponse(app) });
  });

  router.patch("/:id", async (req, res) => {
    const input = updateApplicationSchema.parse(req.body);
    const app = (await applications.update(req.userId!, req.params.id, input)) ?? notFound();
    res.json({ application: toApplicationResponse(app) });
  });

  // Used by the Kanban board when a card is dragged to another column.
  router.patch("/:id/status", async (req, res) => {
    const { status } = changeStatusSchema.parse(req.body);
    const app =
      (await applications.changeStatus(req.userId!, req.params.id, status)) ?? notFound();
    stageMoves.inc({ to_status: status });
    res.json({ application: toApplicationResponse(app) });
  });

  // Timeline of stage changes, oldest first.
  router.get("/:id/history", async (req, res) => {
    const history = (await applications.history(req.userId!, req.params.id)) ?? notFound();
    res.json({
      history: history.map(({ id, fromStatus, toStatus, changedAt }) => ({
        id,
        fromStatus,
        toStatus,
        changedAt,
      })),
    });
  });

  router.delete("/:id", async (req, res) => {
    const deleted = await applications.delete(req.userId!, req.params.id);
    if (!deleted) notFound();
    res.status(204).end();
  });

  return router;
}
