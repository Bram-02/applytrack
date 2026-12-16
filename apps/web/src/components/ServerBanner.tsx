import { useServerStatus } from "../hooks/useServerStatus";

/** Explains the cold start of the free API host instead of leaving a silent, slow page. */
export function ServerBanner() {
  const status = useServerStatus();
  if (status !== "waking" && status !== "unreachable") return null;

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center px-4 pb-4"
    >
      <p className="max-w-xl rounded-md bg-board px-4 py-2.5 text-sm text-flap shadow-lg">
        {status === "waking"
          ? "Waking up the server. The free demo host sleeps when idle, so the first visit can take up to a minute."
          : "The server is not answering. Check your connection and reload the page."}
      </p>
    </div>
  );
}
