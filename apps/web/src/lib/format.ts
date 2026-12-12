const DAY_MS = 24 * 60 * 60 * 1000;

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "2026-12-20T00:00:00.000Z" -> "20 Dec 2026" (dates are stored as UTC days) */
export function formatDate(iso: string | null) {
  return iso ? dateFormat.format(new Date(iso)) : "—";
}

/** ISO string -> value for <input type="date"> */
export function toDateInput(iso: string | null) {
  return iso ? iso.slice(0, 10) : "";
}

/** Whole days from today (local) until a UTC date; negative when past. */
export function daysUntil(iso: string, now = new Date()) {
  const target = new Date(iso);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const day = Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate());
  return Math.round((day - today) / DAY_MS);
}

export function describeDaysLeft(days: number) {
  if (days < 0) return `${-days} ${-days === 1 ? "day" : "days"} ago`;
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}
