import { afterEach, describe, expect, it, vi } from "vitest";
import { mockApi } from "../test/fake-api";
import { api, ApiError, toQuery, tokenStore } from "./api";

afterEach(() => vi.unstubAllGlobals());

describe("api client", () => {
  it("sends JSON and the bearer token", async () => {
    tokenStore.set("abc");
    const fetchMock = mockApi({ "POST /applications": () => ({ status: 201, body: { ok: true } }) });

    await expect(api("/applications", { method: "POST", body: { company: "X" } })).resolves.toEqual({ ok: true });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("/api/applications");
    expect(init?.headers).toMatchObject({ Authorization: "Bearer abc", "Content-Type": "application/json" });
    expect(init?.body).toBe(JSON.stringify({ company: "X" }));
  });

  it("turns error responses into ApiError with field errors", async () => {
    mockApi({
      "POST /auth/register": () => ({
        status: 400,
        body: { error: { message: "Validation failed", details: { email: ["Invalid email address"] } } },
      }),
    });

    const error = (await api("/auth/register", { method: "POST", body: {} }).catch((e) => e)) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, message: "Validation failed" });
    expect(error.fieldErrors.email).toEqual(["Invalid email address"]);
  });

  it("explains when the server cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    await expect(api("/auth/me")).rejects.toMatchObject({ status: 0, message: expect.stringMatching(/reach the server/) });
  });

  it("returns undefined for 204 responses", async () => {
    mockApi({ "DELETE /applications/1": () => ({ status: 204 }) });

    await expect(api("/applications/1", { method: "DELETE" })).resolves.toBeUndefined();
  });
});

describe("toQuery", () => {
  it("skips empty values", () => {
    expect(toQuery({ q: "intern", status: "", page: 2, sort: undefined })).toBe("?q=intern&page=2");
    expect(toQuery({})).toBe("");
  });
});

describe("sleeping or misbehaving hosts", () => {
  it("treats an HTML page (e.g. a wake-up screen) as a temporary 503", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("<html>Starting…</html>", { status: 200, headers: { "Content-Type": "text/html" } })),
    );

    await expect(api("/auth/me")).rejects.toMatchObject({ status: 503, message: expect.stringMatching(/starting up/) });
  });

  it("treats a gateway timeout page as a temporary error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Gateway Timeout", { status: 504 })));

    await expect(api("/auth/me")).rejects.toMatchObject({ status: 503 });
  });
});
