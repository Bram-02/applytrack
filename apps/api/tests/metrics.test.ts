import request from "supertest";
import { describe, expect, it } from "vitest";
import { buildTestApp, registerAndAuth } from "./helpers";

describe("GET /metrics", () => {
  it("exposes Prometheus metrics with route patterns, not raw ids", async () => {
    const { app } = buildTestApp();
    const auth = await registerAndAuth(app, "metrics@example.com");
    const created = await request(app)
      .post("/api/applications")
      .set("Authorization", auth)
      .send({ company: "Acme", position: "Intern" });
    await request(app).get(`/api/applications/${created.body.application.id}`).set("Authorization", auth);
    await request(app)
      .patch(`/api/applications/${created.body.application.id}/status`)
      .set("Authorization", auth)
      .send({ status: "INTERVIEW" });

    const res = await request(app).get("/metrics");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/plain/);
    expect(res.text).toContain("http_request_duration_seconds_bucket");
    expect(res.text).toMatch(/route="\/api\/applications\/:id",status_code="200"/);
    expect(res.text).not.toContain(created.body.application.id);
    expect(res.text).toMatch(/applytrack_auth_attempts_total\{action="register",result="success"[^}]*\} \d+/);
    expect(res.text).toMatch(/applytrack_applications_created_total\{[^}]*\} \d+/);
    expect(res.text).toMatch(/applytrack_stage_moves_total\{to_status="INTERVIEW"[^}]*\} \d+/);
    expect(res.text).toContain("nodejs_eventloop_lag_seconds");
  });

  it("labels unknown routes as unmatched", async () => {
    const { app } = buildTestApp();
    await request(app).get("/api/nope/123");

    const res = await request(app).get("/metrics");

    expect(res.text).toMatch(/route="unmatched",status_code="404"/);
    expect(res.text).not.toContain("/api/nope/123");
  });
});

describe("route labels", () => {
  it("drops the trailing slash of router root paths", async () => {
    const { app } = buildTestApp();
    await request(app).get("/api/health");

    const res = await request(app).get("/metrics");

    expect(res.text).toMatch(/route="\/api\/health",status_code="200"/);
    expect(res.text).not.toContain('route="/api/health/"');
  });
});
