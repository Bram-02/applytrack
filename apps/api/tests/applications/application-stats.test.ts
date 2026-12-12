import request from "supertest";
import { describe, expect, it } from "vitest";
import { computeStats } from "../../src/modules/applications/application.stats";
import { APPLICATION_STATUSES, type ApplicationStatus } from "../../src/modules/applications/application.types";
import { buildTestApp, registerAndAuth } from "../helpers";

const zero = () =>
  Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 0])) as Record<ApplicationStatus, number>;

describe("computeStats", () => {
  it("computes totals and rates, excluding wishlist from submitted", () => {
    const counts = { ...zero(), WISHLIST: 2, APPLIED: 4, ASSESSMENT: 1, INTERVIEW: 2, OFFER: 1, REJECTED: 2 };

    const stats = computeStats(counts, [], new Date());

    expect(stats).toMatchObject({
      total: 12,
      submitted: 10,
      active: 8, // applied + assessment + interview + offer
      responseRate: 60, // 6 of 10 got an answer
      offerRate: 10,
    });
  });

  it("returns 0 rates when nothing was submitted", () => {
    const stats = computeStats({ ...zero(), WISHLIST: 3 }, [], new Date());

    expect(stats).toMatchObject({ submitted: 0, responseRate: 0, offerRate: 0 });
  });
});

describe("GET /api/applications/stats", () => {
  it("returns the caller's dashboard numbers and upcoming deadlines", async () => {
    const { app } = buildTestApp();
    const auth = await registerAndAuth(app);
    const inDays = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000).toISOString();

    const create = (data: Record<string, unknown>) =>
      request(app).post("/api/applications").set("Authorization", auth).send(data);
    await create({ company: "Soon", position: "Intern", deadline: inDays(2) });
    await create({ company: "Later", position: "Intern", deadline: inDays(10), status: "INTERVIEW" });
    await create({ company: "Too far", position: "Intern", deadline: inDays(40) });
    await create({ company: "Closed", position: "Intern", deadline: inDays(1), status: "REJECTED" });
    await create({ company: "Dream job", position: "Engineer", status: "WISHLIST" });

    const res = await request(app).get("/api/applications/stats").set("Authorization", auth);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      days: 14,
      total: 5,
      submitted: 4,
      active: 3,
      responseRate: 50,
      byStatus: { APPLIED: 2, INTERVIEW: 1, REJECTED: 1, WISHLIST: 1, OFFER: 0 },
    });
    expect(res.body.upcomingDeadlines.map((d: { company: string }) => d.company)).toEqual([
      "Soon",
      "Later",
    ]);
    expect(res.body.upcomingDeadlines[0].daysLeft).toBe(2);
  });

  it("does not treat 'stats' as an application id and requires auth", async () => {
    const { app } = buildTestApp();

    expect((await request(app).get("/api/applications/stats")).status).toBe(401);
  });
});
