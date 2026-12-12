import type { Express } from "express";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { buildTestApp, registerAndAuth } from "../helpers";

let app: Express;
let auth: string;
let id: string;

beforeEach(async () => {
  app = buildTestApp().app;
  auth = await registerAndAuth(app);
  const res = await request(app)
    .post("/api/applications")
    .set("Authorization", auth)
    .send({ company: "GDP Labs", position: "SDE Intern" });
  id = res.body.application.id;
});

const moveTo = (status: string, token = auth) =>
  request(app).patch(`/api/applications/${id}/status`).set("Authorization", token).send({ status });

describe("PATCH /api/applications/:id/status", () => {
  it("moves the application to another stage", async () => {
    const res = await moveTo("ASSESSMENT");

    expect(res.status).toBe(200);
    expect(res.body.application.status).toBe("ASSESSMENT");
  });

  it("rejects an unknown stage", async () => {
    const res = await moveTo("HIRED");

    expect(res.status).toBe(400);
    expect(res.body.error.details).toHaveProperty("status");
  });

  it("returns 404 for another user's application", async () => {
    const other = await registerAndAuth(app, "other@example.com");

    expect((await moveTo("OFFER", other)).status).toBe(404);
  });
});

describe("GET /api/applications/:id/history", () => {
  it("returns the full timeline, oldest first, ignoring no-op moves", async () => {
    await moveTo("ASSESSMENT");
    await moveTo("INTERVIEW");
    await moveTo("INTERVIEW");
    await moveTo("OFFER");

    const res = await request(app)
      .get(`/api/applications/${id}/history`)
      .set("Authorization", auth);

    expect(res.status).toBe(200);
    expect(
      res.body.history.map((c: { fromStatus: string | null; toStatus: string }) => [
        c.fromStatus,
        c.toStatus,
      ]),
    ).toEqual([
      [null, "APPLIED"],
      ["APPLIED", "ASSESSMENT"],
      ["ASSESSMENT", "INTERVIEW"],
      ["INTERVIEW", "OFFER"],
    ]);
    expect(res.body.history[0]).toEqual({
      id: expect.any(String),
      fromStatus: null,
      toStatus: "APPLIED",
      changedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    });
  });

  it("returns 404 for another user's application", async () => {
    const other = await registerAndAuth(app, "other@example.com");

    const res = await request(app)
      .get(`/api/applications/${id}/history`)
      .set("Authorization", other);

    expect(res.status).toBe(404);
  });
});
