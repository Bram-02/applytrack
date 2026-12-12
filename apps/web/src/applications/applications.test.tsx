import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tokenStore } from "../lib/api";
import type { Application } from "../lib/types";
import { mockApi, testUser } from "../test/fake-api";
import { renderApp } from "../test/render";

const base: Application = {
  id: "a1",
  company: "GDP Labs",
  position: "SDE Intern",
  location: null,
  workMode: "HYBRID",
  employmentType: "INTERNSHIP",
  status: "ASSESSMENT",
  source: "Catapa",
  jobUrl: null,
  appliedAt: "2026-10-20T00:00:00.000Z",
  deadline: null,
  notes: null,
  createdAt: "2026-10-20T00:00:00.000Z",
  updatedAt: "2026-10-20T00:00:00.000Z",
};

const page = (items: Application[]) => ({
  status: 200,
  body: { items, page: 1, pageSize: 15, total: items.length, totalPages: 1 },
});

beforeEach(() => tokenStore.set("token"));
afterEach(() => vi.unstubAllGlobals());

const me = () => ({ status: 200, body: { user: testUser } });

describe("applications page", () => {
  it("lists applications with their stage", async () => {
    mockApi({ "GET /auth/me": me, "GET /applications": () => page([base]) });
    renderApp("/applications");

    const row = (await screen.findByRole("button", { name: "GDP Labs" })).closest("tr")!;
    expect(within(row).getByText("Assessment")).toBeInTheDocument();
    expect(within(row).getByText("SDE Intern")).toBeInTheDocument();
    expect(screen.getByText("1 application")).toBeInTheDocument();
  });

  it("invites the user to add the first application when empty", async () => {
    mockApi({ "GET /auth/me": me, "GET /applications": () => page([]) });
    renderApp("/applications");

    expect(await screen.findByText("No applications yet")).toBeInTheDocument();
  });

  it("sends the stage filter and search to the API", async () => {
    const fetchMock = mockApi({ "GET /auth/me": me, "GET /applications": () => page([base]) });
    const user = userEvent.setup();
    renderApp("/applications");
    await screen.findByRole("button", { name: "GDP Labs" });

    await user.selectOptions(screen.getByLabelText("Stage"), "INTERVIEW");
    await user.type(screen.getByLabelText("Search company or position"), "labs");

    await waitFor(() => {
      const urls = fetchMock.mock.calls.map(([url]) => String(url));
      expect(urls.some((url) => url.includes("status=INTERVIEW") && url.includes("q=labs"))).toBe(true);
    });
  });

  it("adds an application and shows server validation errors on the right field", async () => {
    const posted: unknown[] = [];
    let attempt = 0;
    mockApi({
      "GET /auth/me": me,
      "GET /applications": () => page([]),
      "POST /applications": (body) => {
        posted.push(body);
        attempt += 1;
        return attempt === 1
          ? {
              status: 400,
              body: { error: { message: "Validation failed", details: { jobUrl: ["Must be an http(s) URL"] } } },
            }
          : { status: 201, body: { application: { ...base, id: "a2", company: "Kalbe" } } };
      },
    });
    const user = userEvent.setup();
    renderApp("/applications");

    await user.click((await screen.findAllByRole("button", { name: "Add application" }))[0]);
    const dialog = screen.getByRole("dialog", { name: "Add application" });
    await user.type(within(dialog).getByLabelText("Company"), "Kalbe");
    await user.type(within(dialog).getByLabelText("Position"), "IT Development Intern");
    await user.type(within(dialog).getByLabelText("Deadline"), "2026-12-20");
    await user.type(within(dialog).getByLabelText("Job posting link"), "ftp://kalbe");
    await user.click(within(dialog).getByRole("button", { name: "Add application" }));

    expect(await within(dialog).findByText("Must be an http(s) URL")).toBeInTheDocument();

    await user.clear(within(dialog).getByLabelText("Job posting link"));
    await user.click(within(dialog).getByRole("button", { name: "Add application" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(posted[1]).toEqual({
      company: "Kalbe",
      position: "IT Development Intern",
      status: "APPLIED",
      workMode: "ONSITE",
      employmentType: "INTERNSHIP",
      deadline: "2026-12-20",
    });
  });

  it("edits an application, moving the stage through the status endpoint", async () => {
    const calls: string[] = [];
    mockApi({
      "GET /auth/me": me,
      "GET /applications": () => page([base]),
      "PATCH /applications/a1": (body) => {
        calls.push(`update ${JSON.stringify(body)}`);
        return { status: 200, body: { application: base } };
      },
      "PATCH /applications/a1/status": (body) => {
        calls.push(`status ${JSON.stringify(body)}`);
        return { status: 200, body: { application: { ...base, status: "INTERVIEW" } } };
      },
    });
    const user = userEvent.setup();
    renderApp("/applications");

    await user.click(await screen.findByRole("button", { name: "GDP Labs" }));
    const dialog = screen.getByRole("dialog", { name: "Edit application" });
    await user.selectOptions(within(dialog).getByLabelText("Stage"), "INTERVIEW");
    await user.type(within(dialog).getByLabelText("Notes"), "Interview with the backend team");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(calls[0]).toContain('"notes":"Interview with the backend team"');
    expect(calls[0]).toContain('"deadline":null');
    expect(calls[1]).toBe('status {"status":"INTERVIEW"}');
  });

  it("closes the dialog with Escape", async () => {
    mockApi({ "GET /auth/me": me, "GET /applications": () => page([base]) });
    const user = userEvent.setup();
    renderApp("/applications");

    await user.click(await screen.findByRole("button", { name: "GDP Labs" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText("Company")).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
