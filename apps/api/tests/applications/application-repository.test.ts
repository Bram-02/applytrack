import { beforeEach, describe, expect, it } from "vitest";
import {
  createApplicationSchema,
  listApplicationsQuerySchema,
} from "../../src/modules/applications/application.schemas";
import { InMemoryApplicationRepository } from "../fakes/in-memory-application-repository";

// Same parsing as the API, so defaults are applied exactly like in production
const input = (data: Record<string, unknown>) => createApplicationSchema.parse(data);
const query = (data: Record<string, unknown> = {}) => listApplicationsQuerySchema.parse(data);

let repo: InMemoryApplicationRepository;

beforeEach(() => {
  repo = new InMemoryApplicationRepository();
});

describe("application repository contract (in-memory)", () => {
  it("scopes every read and write to the owner", async () => {
    const app = await repo.create("alice", input({ company: "Acme", position: "Intern" }));

    await expect(repo.findById("bob", app.id)).resolves.toBeNull();
    await expect(repo.update("bob", app.id, { notes: "hacked" })).resolves.toBeNull();
    await expect(repo.changeStatus("bob", app.id, "OFFER")).resolves.toBeNull();
    await expect(repo.history("bob", app.id)).resolves.toBeNull();
    await expect(repo.delete("bob", app.id)).resolves.toBe(false);
    expect((await repo.list("bob", query())).total).toBe(0);

    await expect(repo.findById("alice", app.id)).resolves.toMatchObject({ notes: null });
  });

  it("records the initial status and every real change", async () => {
    const app = await repo.create("alice", input({ company: "Acme", position: "Intern" }));
    await repo.changeStatus("alice", app.id, "INTERVIEW");
    await repo.changeStatus("alice", app.id, "INTERVIEW"); // no-op
    await repo.changeStatus("alice", app.id, "OFFER");

    const history = await repo.history("alice", app.id);
    expect(history?.map((c) => [c.fromStatus, c.toStatus])).toEqual([
      [null, "APPLIED"],
      ["APPLIED", "INTERVIEW"],
      ["INTERVIEW", "OFFER"],
    ]);
  });

  it("filters by status and searches company/position case-insensitively", async () => {
    await repo.create("alice", input({ company: "GDP Labs", position: "SDE Intern" }));
    await repo.create("alice", input({ company: "Kalbe", position: "IT Intern", status: "INTERVIEW" }));
    await repo.create("alice", input({ company: "Tokopedia", position: "Backend", status: "WISHLIST" }));

    const interns = await repo.list("alice", query({ q: "intern" }));
    expect(interns.items.map((a) => a.company).sort()).toEqual(["GDP Labs", "Kalbe"]);

    const active = await repo.list("alice", query({ status: "APPLIED,INTERVIEW", q: "kal" }));
    expect(active.items.map((a) => a.company)).toEqual(["Kalbe"]);
  });

  it("sorts by deadline with empty deadlines last, and paginates", async () => {
    await repo.create("alice", input({ company: "C", position: "x", deadline: "2026-12-30" }));
    await repo.create("alice", input({ company: "None", position: "x" }));
    await repo.create("alice", input({ company: "A", position: "x", deadline: "2026-12-15" }));
    await repo.create("alice", input({ company: "B", position: "x", deadline: "2026-12-20" }));

    const asc = await repo.list("alice", query({ sort: "deadline", order: "asc" }));
    expect(asc.items.map((a) => a.company)).toEqual(["A", "B", "C", "None"]);

    const desc = await repo.list("alice", query({ sort: "deadline", order: "desc" }));
    expect(desc.items.map((a) => a.company)).toEqual(["C", "B", "A", "None"]);

    const page2 = await repo.list("alice", query({ sort: "company", order: "asc", page: 2, pageSize: 3 }));
    expect(page2).toMatchObject({ total: 4 });
    expect(page2.items.map((a) => a.company)).toEqual(["None"]);
  });

  it("deletes an application together with its history", async () => {
    const app = await repo.create("alice", input({ company: "Acme", position: "Intern" }));

    await expect(repo.delete("alice", app.id)).resolves.toBe(true);
    await expect(repo.findById("alice", app.id)).resolves.toBeNull();
    await expect(repo.history("alice", app.id)).resolves.toBeNull();
  });

  it("counts per status and lists open upcoming deadlines", async () => {
    await repo.create("alice", input({ company: "A", position: "x", deadline: "2026-12-14" }));
    await repo.create("alice", input({ company: "B", position: "x", deadline: "2026-12-13", status: "INTERVIEW" }));
    await repo.create("alice", input({ company: "Closed", position: "x", deadline: "2026-12-13", status: "REJECTED" }));
    await repo.create("alice", input({ company: "Far", position: "x", deadline: "2027-03-01" }));
    await repo.create("bob", input({ company: "Bob's", position: "x", deadline: "2026-12-13" }));

    const counts = await repo.countByStatus("alice");
    expect(counts).toMatchObject({ APPLIED: 2, INTERVIEW: 1, REJECTED: 1, OFFER: 0 });

    const upcoming = await repo.upcomingDeadlines(
      "alice",
      new Date("2026-12-12"),
      new Date("2026-12-26"),
      10,
    );
    expect(upcoming.map((a) => a.company)).toEqual(["B", "A"]);
  });
});
