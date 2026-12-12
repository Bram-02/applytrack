import { createApp, type AppDeps } from "../src/app";
import { InMemoryUserRepository } from "./fakes/in-memory-user-repository";

/**
 * Creates the app with test doubles: a healthy fake database and an
 * in-memory user store. Pass overrides to change either.
 */
export function buildTestApp(overrides: Partial<AppDeps> = {}) {
  const deps: AppDeps = {
    checkDatabase: async () => {},
    users: new InMemoryUserRepository(),
    ...overrides,
  };
  return { app: createApp(deps), deps };
}
