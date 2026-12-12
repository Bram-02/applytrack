import type { ApplicationStatus, EmploymentType, WorkMode } from "./types";

export type Stage = {
  value: ApplicationStatus;
  label: string;
  /** CSS colour variable from the theme */
  color: string;
  /** Finished stages are shown apart on the board */
  closed: boolean;
};

export const STAGES: Stage[] = [
  { value: "WISHLIST", label: "Wishlist", color: "var(--color-stage-wishlist)", closed: false },
  { value: "APPLIED", label: "Applied", color: "var(--color-stage-applied)", closed: false },
  { value: "ASSESSMENT", label: "Assessment", color: "var(--color-stage-assessment)", closed: false },
  { value: "INTERVIEW", label: "Interview", color: "var(--color-stage-interview)", closed: false },
  { value: "OFFER", label: "Offer", color: "var(--color-stage-offer)", closed: false },
  { value: "ACCEPTED", label: "Accepted", color: "var(--color-stage-accepted)", closed: true },
  { value: "REJECTED", label: "Rejected", color: "var(--color-stage-rejected)", closed: true },
  { value: "WITHDRAWN", label: "Withdrawn", color: "var(--color-stage-withdrawn)", closed: true },
];

export const stageOf = (status: ApplicationStatus) => STAGES.find((s) => s.value === status)!;

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  ONSITE: "On-site",
  HYBRID: "Hybrid",
  REMOTE: "Remote",
};

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  INTERNSHIP: "Internship",
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
};
