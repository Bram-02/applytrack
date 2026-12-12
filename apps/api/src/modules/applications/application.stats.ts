import type { ApplicationRecord, ApplicationStatus } from "./application.types";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Stages that mean the company answered (positively or not). */
const RESPONDED: ApplicationStatus[] = ["ASSESSMENT", "INTERVIEW", "OFFER", "ACCEPTED", "REJECTED"];
/** Stages that are still moving. */
const ACTIVE: ApplicationStatus[] = ["APPLIED", "ASSESSMENT", "INTERVIEW", "OFFER"];

const sum = (counts: Record<ApplicationStatus, number>, statuses: ApplicationStatus[]) =>
  statuses.reduce((total, status) => total + counts[status], 0);

/** Percentage with one decimal; 0 when there is nothing to divide by. */
const percent = (part: number, whole: number) =>
  whole === 0 ? 0 : Math.round((part / whole) * 1000) / 10;

export function computeStats(
  counts: Record<ApplicationStatus, number>,
  upcoming: ApplicationRecord[],
  now: Date,
) {
  const total = sum(counts, Object.keys(counts) as ApplicationStatus[]);
  // Wishlist items were never sent, so they do not count as submitted
  const submitted = total - counts.WISHLIST;

  return {
    total,
    byStatus: counts,
    active: sum(counts, ACTIVE),
    submitted,
    responseRate: percent(sum(counts, RESPONDED), submitted),
    offerRate: percent(counts.OFFER + counts.ACCEPTED, submitted),
    upcomingDeadlines: upcoming.map((app) => ({
      id: app.id,
      company: app.company,
      position: app.position,
      status: app.status,
      deadline: app.deadline,
      daysLeft: Math.max(0, Math.ceil((app.deadline!.getTime() - now.getTime()) / DAY_MS)),
    })),
  };
}
