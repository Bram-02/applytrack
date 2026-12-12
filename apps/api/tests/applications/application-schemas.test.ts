import { describe, expect, it } from "vitest";
import {
  createApplicationSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
} from "../../src/modules/applications/application.schemas";

describe("createApplicationSchema", () => {
  it("applies defaults and trims text", () => {
    const result = createApplicationSchema.parse({ company: "  GDP Labs ", position: "SDE Intern" });

    expect(result).toEqual({
      company: "GDP Labs",
      position: "SDE Intern",
      workMode: "ONSITE",
      employmentType: "INTERNSHIP",
      status: "APPLIED",
    });
  });

  it("parses date-only and date-time strings into Dates", () => {
    const result = createApplicationSchema.parse({
      company: "Kalbe",
      position: "IT Intern",
      appliedAt: "2026-10-28",
      deadline: "2026-12-20T17:00:00+07:00",
    });

    expect(result.appliedAt).toEqual(new Date("2026-10-28"));
    expect(result.deadline?.toISOString()).toBe("2026-12-20T10:00:00.000Z");
  });

  it("rejects bad dates, non-http URLs and unknown enums", () => {
    const result = createApplicationSchema.safeParse({
      company: "X",
      position: "Y",
      deadline: "20/12/2026",
      jobUrl: "javascript:alert(1)",
      workMode: "MOON",
    });

    expect(result.success).toBe(false);
    const paths = result.error!.issues.map((issue) => issue.path[0]).sort();
    expect(paths).toEqual(["deadline", "jobUrl", "workMode"]);
  });

  it("ignores fields the client must not set", () => {
    const result = createApplicationSchema.parse({
      company: "X",
      position: "Y",
      userId: "someone-else",
      id: "forced-id",
    });

    expect(result).not.toHaveProperty("userId");
    expect(result).not.toHaveProperty("id");
  });
});

describe("updateApplicationSchema", () => {
  it("allows clearing optional fields with null", () => {
    expect(updateApplicationSchema.parse({ deadline: null, notes: null })).toEqual({
      deadline: null,
      notes: null,
    });
  });

  it("does not allow changing status here", () => {
    expect(updateApplicationSchema.safeParse({ status: "OFFER" }).success).toBe(false);
  });

  it("rejects an empty update", () => {
    expect(updateApplicationSchema.safeParse({}).success).toBe(false);
  });
});

describe("listApplicationsQuerySchema", () => {
  it("has sensible defaults", () => {
    expect(listApplicationsQuerySchema.parse({})).toEqual({
      sort: "updatedAt",
      order: "desc",
      page: 1,
      pageSize: 20,
    });
  });

  it("accepts comma-separated and repeated status filters", () => {
    expect(listApplicationsQuerySchema.parse({ status: "applied,INTERVIEW" }).status).toEqual([
      "APPLIED",
      "INTERVIEW",
    ]);
    expect(listApplicationsQuerySchema.parse({ status: ["OFFER", "REJECTED"] }).status).toEqual([
      "OFFER",
      "REJECTED",
    ]);
  });

  it("caps the page size", () => {
    expect(listApplicationsQuerySchema.safeParse({ pageSize: "500" }).success).toBe(false);
  });
});
