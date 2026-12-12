import { vi } from "vitest";

type Handler = (body: unknown, init: RequestInit) => { status: number; body?: unknown };
type Routes = Record<string, Handler>;

/**
 * Replaces fetch with a tiny router keyed by "METHOD /path" (path without query).
 * Unknown routes answer 404 so a missing mock fails loudly.
 */
export function mockApi(routes: Routes) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input), "http://localhost");
    const key = `${init.method ?? "GET"} ${url.pathname.replace(/^\/api/, "")}`;
    const handler = routes[key];
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    const result = handler
      ? handler(body, init)
      : { status: 404, body: { error: { message: `No mock for ${key}` } } };
    return new Response(result.body === undefined ? null : JSON.stringify(result.body), {
      status: result.status,
      headers: { "Content-Type": "application/json" },
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

export const testUser = {
  id: "u1",
  name: "Bram Naibaho",
  email: "bram@example.com",
  createdAt: "2026-12-12T00:00:00.000Z",
};
