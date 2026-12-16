import { useEffect, useState } from "react";
import { api, sleep } from "../lib/api";

export type ServerStatus = "checking" | "waking" | "ready" | "unreachable";

const SLOW_AFTER_MS = 2500;
const RETRY_MS = 3000;
const GIVE_UP_AFTER_MS = 120_000;

/**
 * Pings /api/health until it answers. If that takes longer than a moment the
 * status becomes "waking" so the UI can explain the delay instead of looking broken.
 */
export function useServerStatus(): ServerStatus {
  const [status, setStatus] = useState<ServerStatus>("checking");

  useEffect(() => {
    let cancelled = false;
    const started = Date.now();
    const slowTimer = setTimeout(() => !cancelled && setStatus((s) => (s === "checking" ? "waking" : s)), SLOW_AFTER_MS);

    (async () => {
      while (!cancelled) {
        try {
          await api("/health");
          if (!cancelled) setStatus("ready");
          return;
        } catch {
          if (Date.now() - started > GIVE_UP_AFTER_MS) {
            if (!cancelled) setStatus("unreachable");
            return;
          }
          await sleep(RETRY_MS);
        }
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(slowTimer);
    };
  }, []);

  return status;
}
