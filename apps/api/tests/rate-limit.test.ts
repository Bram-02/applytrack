import request from "supertest";
import { describe, expect, it } from "vitest";
import { config } from "../src/config";
import { buildTestApp } from "./helpers";

describe("auth rate limiting", () => {
  it(`allows ${config.AUTH_RATE_LIMIT} attempts per window, then answers 429`, async () => {
    const { app } = buildTestApp();
    const attempt = () =>
      request(app).post("/api/auth/login").send({ email: "nobody@example.com", password: "wrong-password" });

    for (let i = 0; i < config.AUTH_RATE_LIMIT; i++) {
      expect((await attempt()).status).toBe(401);
    }

    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.message).toMatch(/Too many attempts/);
    expect(blocked.headers["ratelimit-policy"]).toBeDefined();
  });

  it("does not limit other routes", async () => {
    const { app } = buildTestApp();

    for (let i = 0; i < config.AUTH_RATE_LIMIT + 5; i++) {
      expect((await request(app).get("/api/health")).status).toBe(200);
    }
  });
});
