import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tokenStore } from "../lib/api";
import type { Stats } from "../lib/types";
import { mockApi, testUser } from "../test/fake-api";
import { renderApp } from "../test/render";

const zero = { WISHLIST: 0, APPLIED: 0, ASSESSMENT: 0, INTERVIEW: 0, OFFER: 0, ACCEPTED: 0, REJECTED: 0, WITHDRAWN: 0 };

function withStats(stats: Stats) {
  mockApi({
    "GET /auth/me": () => ({ status: 200, body: { user: testUser } }),
    "GET /applications/stats": () => ({ status: 200, body: stats }),
  });
}

beforeEach(() => tokenStore.set("token"));
afterEach(() => vi.unstubAllGlobals());

describe("dashboard", () => {
  it("shows deadlines, key numbers and the pipeline", async () => {
    withStats({
      days: 14,
      total: 4,
      byStatus: { ...zero, APPLIED: 2, INTERVIEW: 1, REJECTED: 1 },
      active: 3,
      submitted: 4,
      responseRate: 50,
      offerRate: 0,
      upcomingDeadlines: [
        { id: "a", company: "GDP Labs", position: "SDE Intern", status: "INTERVIEW", deadline: "2026-12-14T00:00:00.000Z", daysLeft: 2 },
      ],
    });
    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Hi, Bram" })).toBeInTheDocument();
    expect(await screen.findByText("3 in progress, 1 due in the next 14 days.")).toBeInTheDocument();

    const board = screen.getByRole("region", { name: "Next deadlines" });
    expect(within(board).getByText("GDP Labs")).toBeInTheDocument();
    expect(within(board).getByText("14 Dec")).toBeInTheDocument(); // screen-reader text of the flaps
    expect(within(board).getByText("02")).toBeInTheDocument();

    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Applied 2, Assessment 0, Interview 1/ })).toBeInTheDocument();
  });

  it("guides a new user when nothing is tracked", async () => {
    withStats({ days: 14, total: 0, byStatus: zero, active: 0, submitted: 0, responseRate: 0, offerRate: 0, upcomingDeadlines: [] });
    renderApp("/");

    expect(await screen.findByText("Your board is empty")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to applications" })).toHaveAttribute("href", "/applications");
  });
});
