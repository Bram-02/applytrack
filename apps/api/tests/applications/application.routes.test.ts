import type { Express } from "express";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { buildTestApp, registerAndAuth } from "../helpers";

let app: Express;
let auth: string;

const gdp = {
  company: "GDP Labs",
  position: "Software Development Engineer Intern",
  location: "Jakarta",
  workMode: "HYBRID",
  source: "Catapa",
  jobUrl: "https://example.com/jobs/sde-intern",
  appliedAt: "2026-10-20",
  deadline: "2026-12-20",
};

beforeEach(async () => {
  app = buildTestApp().app;
  auth = await registerAndAuth(app);
});

async function createApplication(data: Record<string, unknown> = gdp, token = auth) {
  const res = await request(app).post("/api/applications").set("Authorization", token).send(data);
  expect(res.status).toBe(201);
  return res.body.application;
}

describe("authentication", () => {
  it("requires a token on every applications route", async () => {
    const responses = await Promise.all([
      request(app).get("/api/applications"),
      request(app).post("/api/applications").send(gdp),
      request(app).get("/api/applications/some-id"),
      request(app).patch("/api/applications/some-id").send({ notes: "x" }),
      request(app).delete("/api/applications/some-id"),
    ]);

    expect(responses.map((r) => r.status)).toEqual([401, 401, 401, 401, 401]);
  });
});

describe("POST /api/applications", () => {
  it("creates an application with defaults and a Location header", async () => {
    const res = await request(app)
      .post("/api/applications")
      .set("Authorization", auth)
      .send({ company: "Kalbe", position: "IT Development Intern" });

    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/api/applications/${res.body.application.id}`);
    expect(res.body.application).toMatchObject({
      company: "Kalbe",
      status: "APPLIED",
      workMode: "ONSITE",
      employmentType: "INTERNSHIP",
      deadline: null,
    });
    expect(res.body.application).not.toHaveProperty("userId");
  });

  it("returns 400 with field errors", async () => {
    const res = await request(app)
      .post("/api/applications")
      .set("Authorization", auth)
      .send({ company: "", deadline: "tomorrow" });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details).sort()).toEqual(["company", "deadline", "position"]);
  });
});

describe("GET /api/applications/:id", () => {
  it("returns the application with dates as ISO strings", async () => {
    const created = await createApplication();

    const res = await request(app).get(`/api/applications/${created.id}`).set("Authorization", auth);

    expect(res.status).toBe(200);
    expect(res.body.application).toMatchObject({
      id: created.id,
      company: "GDP Labs",
      deadline: "2026-12-20T00:00:00.000Z",
    });
  });

  it("returns 404 for a missing id", async () => {
    const res = await request(app).get("/api/applications/missing").set("Authorization", auth);

    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe("Application not found");
  });

  it("returns 404 (not 403) for another user's application", async () => {
    const created = await createApplication();
    const other = await registerAndAuth(app, "other@example.com");

    const res = await request(app).get(`/api/applications/${created.id}`).set("Authorization", other);

    expect(res.status).toBe(404);
  });
});

describe("PATCH /api/applications/:id", () => {
  it("updates given fields and clears fields set to null", async () => {
    const created = await createApplication();

    const res = await request(app)
      .patch(`/api/applications/${created.id}`)
      .set("Authorization", auth)
      .send({ notes: "Online test on Evalground", deadline: null });

    expect(res.status).toBe(200);
    expect(res.body.application).toMatchObject({
      company: "GDP Labs",
      notes: "Online test on Evalground",
      deadline: null,
    });
  });

  it("does not let another user update it", async () => {
    const created = await createApplication();
    const other = await registerAndAuth(app, "other@example.com");

    const res = await request(app)
      .patch(`/api/applications/${created.id}`)
      .set("Authorization", other)
      .send({ notes: "mine now" });

    expect(res.status).toBe(404);
  });

  it("rejects an empty update", async () => {
    const created = await createApplication();

    const res = await request(app)
      .patch(`/api/applications/${created.id}`)
      .set("Authorization", auth)
      .send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /api/applications/:id", () => {
  it("deletes and then returns 404", async () => {
    const created = await createApplication();

    const first = await request(app).delete(`/api/applications/${created.id}`).set("Authorization", auth);
    const second = await request(app).delete(`/api/applications/${created.id}`).set("Authorization", auth);

    expect(first.status).toBe(204);
    expect(second.status).toBe(404);
  });
});

describe("GET /api/applications", () => {
  beforeEach(async () => {
    await createApplication({ company: "GDP Labs", position: "SDE Intern", deadline: "2026-12-20" });
    await createApplication({ company: "Kalbe", position: "IT Intern", status: "INTERVIEW" });
    await createApplication({ company: "Tokopedia", position: "Backend Engineer", status: "WISHLIST" });
  });

  it("returns a page with metadata", async () => {
    const res = await request(app)
      .get("/api/applications?pageSize=2")
      .set("Authorization", auth);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 2, total: 3, totalPages: 2 });
    expect(res.body.items).toHaveLength(2);
  });

  it("filters by status and searches", async () => {
    const res = await request(app)
      .get("/api/applications?status=APPLIED,INTERVIEW&q=intern&sort=company&order=asc")
      .set("Authorization", auth);

    expect(res.body.items.map((a: { company: string }) => a.company)).toEqual(["GDP Labs", "Kalbe"]);
  });

  it("only lists the caller's applications", async () => {
    const other = await registerAndAuth(app, "other@example.com");

    const res = await request(app).get("/api/applications").set("Authorization", other);

    expect(res.body).toMatchObject({ total: 0, items: [] });
  });

  it("returns 400 for an invalid query", async () => {
    const res = await request(app)
      .get("/api/applications?status=HIRED&pageSize=1000")
      .set("Authorization", auth);

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details).sort()).toEqual(["pageSize", "status"]);
  });
});
