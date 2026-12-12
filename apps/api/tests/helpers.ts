import request from "supertest";
import { createApp, type AppDeps } from "../src/app";
import { InMemoryApplicationRepository } from "./fakes/in-memory-application-repository";
import { InMemoryUserRepository } from "./fakes/in-memory-user-repository";

/**
 * Creates the app with test doubles: a healthy fake database and
 * in-memory user and application stores. Pass overrides to change any.
 */
export function buildTestApp(overrides: Partial<AppDeps> = {}) {
  const deps: AppDeps = {
    checkDatabase: async () => {},
    users: new InMemoryUserRepository(),
    applications: new InMemoryApplicationRepository(),
    ...overrides,
  };
  return { app: createApp(deps), deps };
}

/** Registers a user through the API and returns an Authorization header value. */
export async function registerAndAuth(
  app: ReturnType<typeof createApp>,
  email = "bram@example.com",
): Promise<string> {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ name: "Test User", email, password: "s3cure-pass" });
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return `Bearer ${res.body.token}`;
}
