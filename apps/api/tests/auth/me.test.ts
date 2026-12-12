import jwt from "jsonwebtoken";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { config } from "../../src/config";
import { signAccessToken } from "../../src/modules/auth/token";
import { buildTestApp } from "../helpers";

async function registeredApp() {
  const { app } = buildTestApp();
  const res = await request(app)
    .post("/api/auth/register")
    .send({ name: "Bram", email: "bram@example.com", password: "s3cure-pass" });
  return { app, token: res.body.token as string };
}

describe("GET /api/auth/me", () => {
  it("returns the current user for a valid token", async () => {
    const { app, token } = await registeredApp();

    const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ name: "Bram", email: "bram@example.com" });
    expect(res.body.user).not.toHaveProperty("passwordHash");
  });

  it("returns 401 without a token", async () => {
    const { app } = buildTestApp();

    const res = await request(app).get("/api/auth/me");

    expect(res.status).toBe(401);
    expect(res.headers["www-authenticate"]).toBe("Bearer");
    expect(res.body.error.message).toBe("Missing bearer token");
  });

  it("returns 401 for a malformed Authorization header", async () => {
    const { app, token } = await registeredApp();

    const res = await request(app).get("/api/auth/me").set("Authorization", `Token ${token}`);

    expect(res.status).toBe(401);
  });

  it("returns 401 for an expired token", async () => {
    const { app } = buildTestApp();
    const expired = jwt.sign({ exp: Math.floor(Date.now() / 1000) - 1 }, config.JWT_SECRET, {
      subject: "someone",
      issuer: "applytrack-api",
    });

    const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${expired}`);

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe("Invalid or expired token");
  });

  it("returns 401 when the user no longer exists", async () => {
    const { app } = buildTestApp();

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${signAccessToken("deleted-user-id")}`);

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe("User no longer exists");
  });
});
