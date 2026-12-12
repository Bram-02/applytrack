import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import type { Express } from "express";
import { verifyAccessToken } from "../../src/modules/auth/token";
import { InMemoryUserRepository } from "../fakes/in-memory-user-repository";
import { buildTestApp } from "../helpers";

const validUser = { name: "Bram Naibaho", email: "bram@example.com", password: "s3cure-pass" };

let app: Express;
let users: InMemoryUserRepository;

beforeEach(() => {
  users = new InMemoryUserRepository();
  app = buildTestApp({ users }).app;
});

describe("POST /api/auth/register", () => {
  it("creates a user and returns a token", async () => {
    const res = await request(app).post("/api/auth/register").send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: "Bram Naibaho", email: "bram@example.com" });
    expect(res.body.user).not.toHaveProperty("passwordHash");
    expect(verifyAccessToken(res.body.token).userId).toBe(res.body.user.id);
  });

  it("stores a hash, not the plain password", async () => {
    await request(app).post("/api/auth/register").send(validUser);

    const [stored] = users.all();
    expect(stored.passwordHash).not.toBe(validUser.password);
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it("normalizes the email (trim + lowercase)", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, email: "  Bram@Example.COM " });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("bram@example.com");
  });

  it("returns 409 when the email is already registered", async () => {
    await request(app).post("/api/auth/register").send(validUser);
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, email: "BRAM@example.com" });

    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe("Email is already registered");
  });

  it("returns 400 with field errors for invalid input", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "B", email: "not-an-email", password: "short" });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details).sort()).toEqual(["email", "name", "password"]);
  });

  it("returns 400 when the body is missing", async () => {
    const res = await request(app).post("/api/auth/register");

    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/login", () => {
  beforeEach(async () => {
    await request(app).post("/api/auth/register").send(validUser);
  });

  it("returns a token for correct credentials", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "Bram@Example.com", password: validUser.password });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("bram@example.com");
    expect(verifyAccessToken(res.body.token).userId).toBe(res.body.user.id);
  });

  it("returns the same 401 for a wrong password and an unknown email", async () => {
    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: validUser.email, password: "wrong-password" });
    const unknownEmail = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: validUser.password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });
});
