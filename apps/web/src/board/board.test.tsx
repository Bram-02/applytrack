import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tokenStore } from "../lib/api";
import type { Application } from "../lib/types";
import { mockApi, testUser } from "../test/fake-api";
import { renderApp } from "../test/render";

const app = (id: string, company: string, status: Application["status"]): Application => ({
  id,
  company,
  position: "Intern",
  location: null,
  workMode: "ONSITE",
  employmentType: "INTERNSHIP",
  status,
  source: null,
  jobUrl: null,
  appliedAt: null,
  deadline: null,
  notes: null,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
});

const items = [
  app("1", "GDP Labs", "ASSESSMENT"),
  app("2", "Kalbe", "APPLIED"),
  app("3", "Sinar Logistik", "APPLIED"),
  app("4", "Arunika Pay", "REJECTED"),
];

beforeEach(() => {
  tokenStore.set("token");
  mockApi({
    "GET /auth/me": () => ({ status: 200, body: { user: testUser } }),
    "GET /applications": () => ({
      status: 200,
      body: { items, page: 1, pageSize: 100, total: items.length, totalPages: 1 },
    }),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("board", () => {
  it("puts each application in its stage column", async () => {
    renderApp("/board");

    const applied = await screen.findByRole("region", { name: "Applied, 2" });
    expect(within(applied).getByText("Kalbe")).toBeInTheDocument();
    expect(within(applied).getByText("Sinar Logistik")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Rejected, 1" })).getByText("Arunika Pay")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Offer, 0" })).toBeInTheDocument();
  });

  it("opens a card for editing and adds straight into a column", async () => {
    const user = userEvent.setup();
    renderApp("/board");

    await user.click(await screen.findByRole("button", { name: /GDP Labs/ }));
    expect(screen.getByRole("dialog", { name: "Edit application" })).toBeInTheDocument();
    await user.keyboard("{Escape}");

    await user.click(screen.getByRole("button", { name: "Add to Interview" }));
    const dialog = screen.getByRole("dialog", { name: "Add application" });
    expect(within(dialog).getByLabelText("Stage")).toHaveValue("INTERVIEW");
  });
});
