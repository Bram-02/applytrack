import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { tokenStore } from "../lib/api";
import { mockApi, testUser } from "../test/fake-api";
import { renderApp } from "../test/render";

// Skip the real 3-second waits between retries
vi.mock("../lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/api")>()),
  sleep: () => Promise.resolve(),
}));

afterEach(() => vi.unstubAllGlobals());

describe("session restore while the server wakes up", () => {
  it("keeps the session and retries until the API answers", async () => {
    tokenStore.set("saved");
    let calls = 0;
    mockApi({
      "GET /auth/me": () => {
        calls += 1;
        return calls < 3
          ? { status: 503, body: { error: { message: "Service Unavailable" } } }
          : { status: 200, body: { user: testUser } };
      },
      "GET /applications/stats": () => ({ status: 503, body: { error: { message: "later" } } }),
    });

    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Hi, Bram" })).toBeInTheDocument();
    expect(calls).toBe(3);
    expect(tokenStore.get()).toBe("saved");
  });
});
