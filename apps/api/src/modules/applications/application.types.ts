// Mirrors the enums in prisma/schema.prisma. Keeping them here lets the domain
// code and tests work without a generated Prisma client.

export const APPLICATION_STATUSES = [
  "WISHLIST",
  "APPLIED",
  "ASSESSMENT",
  "INTERVIEW",
  "OFFER",
  "ACCEPTED",
  "REJECTED",
  "WITHDRAWN",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const WORK_MODES = ["ONSITE", "HYBRID", "REMOTE"] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const EMPLOYMENT_TYPES = ["INTERNSHIP", "FULL_TIME", "PART_TIME", "CONTRACT"] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

/** Stages after which the application is finished (no more deadlines to chase). */
export const CLOSED_STATUSES: readonly ApplicationStatus[] = ["ACCEPTED", "REJECTED", "WITHDRAWN"];

export type ApplicationRecord = {
  id: string;
  userId: string;
  company: string;
  position: string;
  location: string | null;
  workMode: WorkMode;
  employmentType: EmploymentType;
  status: ApplicationStatus;
  source: string | null;
  jobUrl: string | null;
  appliedAt: Date | null;
  deadline: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type StatusChangeRecord = {
  id: string;
  applicationId: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  changedAt: Date;
};
