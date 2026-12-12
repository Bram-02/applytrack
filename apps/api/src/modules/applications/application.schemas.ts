import { z } from "zod";
import { APPLICATION_STATUSES, EMPLOYMENT_TYPES, WORK_MODES } from "./application.types";

/** Accepts "2026-12-20" or a full ISO date-time and turns it into a Date. */
const isoDate = z
  .union([z.iso.date(), z.iso.datetime({ offset: true })], {
    error: "Use an ISO date, e.g. 2026-12-20",
  })
  .transform((value) => new Date(value));

const text = (max: number) => z.string().trim().min(1).max(max);
const httpUrl = z.url({ protocol: /^https?$/, error: "Must be an http(s) URL" }).max(2048);

const status = z.enum(APPLICATION_STATUSES);

// Fields shared by create and update, without defaults.
const fields = {
  company: text(120),
  position: text(120),
  location: text(120),
  workMode: z.enum(WORK_MODES),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  source: text(60),
  jobUrl: httpUrl,
  appliedAt: isoDate,
  deadline: isoDate,
  notes: z.string().trim().max(5000),
};

export const createApplicationSchema = z.object({
  company: fields.company,
  position: fields.position,
  location: fields.location.optional(),
  workMode: fields.workMode.default("ONSITE"),
  employmentType: fields.employmentType.default("INTERNSHIP"),
  status: status.default("APPLIED"),
  source: fields.source.optional(),
  jobUrl: fields.jobUrl.optional(),
  appliedAt: fields.appliedAt.optional(),
  deadline: fields.deadline.optional(),
  notes: fields.notes.optional(),
});

/**
 * Partial update. Optional fields accept null to clear them.
 * Status is changed through its own endpoint so every change is recorded.
 */
export const updateApplicationSchema = z
  .object({
    company: fields.company.optional(),
    position: fields.position.optional(),
    location: fields.location.nullable().optional(),
    workMode: fields.workMode.optional(),
    employmentType: fields.employmentType.optional(),
    source: fields.source.nullable().optional(),
    jobUrl: fields.jobUrl.nullable().optional(),
    appliedAt: fields.appliedAt.nullable().optional(),
    deadline: fields.deadline.nullable().optional(),
    notes: fields.notes.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { error: "Provide at least one field to update" });

export const changeStatusSchema = z.object({ status });

const SORT_FIELDS = ["updatedAt", "createdAt", "appliedAt", "deadline", "company"] as const;

export const listApplicationsQuerySchema = z.object({
  // ?status=APPLIED,INTERVIEW or ?status=APPLIED&status=INTERVIEW
  status: z
    .preprocess(
      (value) =>
        (Array.isArray(value) ? value : [value])
          .flatMap((item) => String(item).split(","))
          .map((item) => item.trim().toUpperCase())
          .filter(Boolean),
      z.array(status),
    )
    .optional(),
  q: z.string().trim().min(1).max(100).optional(),
  sort: z.enum(SORT_FIELDS).default("updatedAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const statsQuerySchema = z.object({
  // How far ahead to look for deadlines
  days: z.coerce.number().int().min(1).max(90).default(14),
});

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>;
export type ListApplicationsQuery = z.infer<typeof listApplicationsQuerySchema>;
export type SortField = (typeof SORT_FIELDS)[number];
