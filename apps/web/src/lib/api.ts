const BASE_URL = import.meta.env.VITE_API_URL ?? "/api";
const TOKEN_KEY = "applytrack.token";

/** An error response from the API, with field errors when validation failed. */
export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string[]>;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors =
      details && typeof details === "object" ? (details as Record<string, string[]>) : {};
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

let onUnauthorized: (() => void) | undefined;

/** Called when a signed-in request gets 401 (expired or revoked token). */
export function setUnauthorizedHandler(handler: (() => void) | undefined) {
  onUnauthorized = handler;
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
};

export async function api<T>(path: string, { method = "GET", body, signal }: RequestOptions = {}) {
  const token = tokenStore.get();
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(0, "Can't reach the server. Check that the API is running.");
  }

  if (response.status === 204) return undefined as T;

  // A sleeping free-tier host or a proxy error page answers with HTML, not JSON
  const isJson = response.headers.get("content-type")?.includes("application/json") ?? false;
  if (!isJson && (response.ok || response.status >= 500)) {
    throw new ApiError(503, "The server is starting up. Try again in a moment.");
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && token) onUnauthorized?.();
    throw new ApiError(
      response.status,
      data?.error?.message ?? `Request failed (${response.status})`,
      data?.error?.details,
    );
  }

  return data as T;
}

/** Builds "?a=1&b=2", skipping empty values. */
export function toQuery(params: Record<string, string | number | undefined | null>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

/** Errors worth retrying: no connection, server starting up, gateway timeouts. */
export function isTransient(error: unknown) {
  return error instanceof ApiError && (error.status === 0 || error.status >= 500);
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
