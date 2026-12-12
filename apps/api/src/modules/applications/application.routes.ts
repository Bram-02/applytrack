import { Router } from "express";
import { requireAuth } from "../../middleware/require-auth";
import { HttpError } from "../../utils/http-error";
import type { ApplicationRepository } from "./application.repository";
import {
  createApplicationSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
} from "./application.schemas";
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

    res.status(201).location(`/api/applications/${app.id}`).json({
      application: toApplicationResponse(app),
    });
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

  router.delete("/:id", async (req, res) => {
    const deleted = await applications.delete(req.userId!, req.params.id);
    if (!deleted) notFound();
    res.status(204).end();
  });

  return router;
}
