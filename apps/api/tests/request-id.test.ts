import request from "supertest";
import { describe, expect, it } from "vitest";
import { buildTestApp } from "./helpers";

describe("request ids", () => {
  it("generates a request id and returns it", async () => {
    const res = await request(buildTestApp().app).get("/api/health");

    expect(res.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("reuses a valid incoming X-Request-Id", async () => {
    const res = await request(buildTestApp().app).get("/api/health").set("X-Request-Id", "trace-abc-123");

    expect(res.headers["x-request-id"]).toBe("trace-abc-123");
  });

  it("ignores an unsafe incoming id", async () => {
    const res = await request(buildTestApp().app)
      .get("/api/health")
      .set("X-Request-Id", "<script>alert(1)</script>");

    expect(res.headers["x-request-id"]).not.toContain("<");
  });
});
