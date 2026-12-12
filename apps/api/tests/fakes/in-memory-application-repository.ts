import { randomUUID } from "node:crypto";
import type { ApplicationRepository } from "../../src/modules/applications/application.repository";
import type {
  CreateApplicationInput,
  ListApplicationsQuery,
  UpdateApplicationInput,
} from "../../src/modules/applications/application.schemas";
import {
  APPLICATION_STATUSES,
  CLOSED_STATUSES,
  type ApplicationRecord,
  type ApplicationStatus,
  type StatusChangeRecord,
} from "../../src/modules/applications/application.types";

type Comparable = string | number;

function sortValue(app: ApplicationRecord, field: ListApplicationsQuery["sort"]): Comparable | null {
  const value = app[field];
  if (value === null) return null;
  return value instanceof Date ? value.getTime() : value;
}

/** Test double that follows the same rules as the Prisma repository. */
export class InMemoryApplicationRepository implements ApplicationRepository {
  private readonly apps = new Map<string, ApplicationRecord>();
  private readonly changes: StatusChangeRecord[] = [];
  private clock = 0;

  /** Strictly increasing timestamps so ordering in tests is deterministic. */
  private now() {
    this.clock += 1;
    return new Date(Date.UTC(2026, 0, 1) + this.clock * 1000);
  }

  private owned(userId: string, id: string) {
    const app = this.apps.get(id);
    return app && app.userId === userId ? app : null;
  }

  private record(applicationId: string, fromStatus: ApplicationStatus | null, toStatus: ApplicationStatus) {
    this.changes.push({ id: randomUUID(), applicationId, fromStatus, toStatus, changedAt: this.now() });
  }

  async create(userId: string, input: CreateApplicationInput) {
    const timestamp = this.now();
    const app: ApplicationRecord = {
      id: randomUUID(),
      userId,
      company: input.company,
      position: input.position,
      location: input.location ?? null,
      workMode: input.workMode,
      employmentType: input.employmentType,
      status: input.status,
      source: input.source ?? null,
      jobUrl: input.jobUrl ?? null,
      appliedAt: input.appliedAt ?? null,
      deadline: input.deadline ?? null,
      notes: input.notes ?? null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    this.apps.set(app.id, app);
    this.record(app.id, null, app.status);
    return { ...app };
  }

  async findById(userId: string, id: string) {
    const app = this.owned(userId, id);
    return app ? { ...app } : null;
  }

  async list(userId: string, query: ListApplicationsQuery) {
    const q = query.q?.toLowerCase();
    const direction = query.order === "asc" ? 1 : -1;

    const matches = [...this.apps.values()]
      .filter((app) => app.userId === userId)
      .filter((app) => !query.status?.length || query.status.includes(app.status))
      .filter(
        (app) =>
          !q || app.company.toLowerCase().includes(q) || app.position.toLowerCase().includes(q),
      )
      .sort((a, b) => {
        const va = sortValue(a, query.sort);
        const vb = sortValue(b, query.sort);
        if (va === null || vb === null) {
          if (va !== vb) return va === null ? 1 : -1; // nulls last in both directions
        } else if (va !== vb) {
          return (va < vb ? -1 : 1) * direction;
        }
        return a.id < b.id ? -1 : 1;
      });

    const start = (query.page - 1) * query.pageSize;
    return {
      items: matches.slice(start, start + query.pageSize).map((app) => ({ ...app })),
      total: matches.length,
    };
  }

  async update(userId: string, id: string, input: UpdateApplicationInput) {
    const app = this.owned(userId, id);
    if (!app) return null;
    Object.assign(app, input, { updatedAt: this.now() });
    return { ...app };
  }

  async delete(userId: string, id: string) {
    if (!this.owned(userId, id)) return false;
    this.apps.delete(id);
    // Cascade, like ON DELETE CASCADE in PostgreSQL
    for (let i = this.changes.length - 1; i >= 0; i--) {
      if (this.changes[i].applicationId === id) this.changes.splice(i, 1);
    }
    return true;
  }

  async changeStatus(userId: string, id: string, status: ApplicationStatus) {
    const app = this.owned(userId, id);
    if (!app) return null;
    if (app.status !== status) {
      this.record(id, app.status, status);
      app.status = status;
      app.updatedAt = this.now();
    }
    return { ...app };
  }

  async history(userId: string, id: string) {
    if (!this.owned(userId, id)) return null;
    return this.changes.filter((change) => change.applicationId === id).map((c) => ({ ...c }));
  }

  async countByStatus(userId: string) {
    const counts = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 0])) as Record<
      ApplicationStatus,
      number
    >;
    for (const app of this.apps.values()) {
      if (app.userId === userId) counts[app.status] += 1;
    }
    return counts;
  }

  async upcomingDeadlines(userId: string, from: Date, to: Date, limit: number) {
    return [...this.apps.values()]
      .filter((app) => app.userId === userId && app.deadline !== null)
      .filter((app) => app.deadline! >= from && app.deadline! <= to)
      .filter((app) => !CLOSED_STATUSES.includes(app.status))
      .sort((a, b) => a.deadline!.getTime() - b.deadline!.getTime() || (a.id < b.id ? -1 : 1))
      .slice(0, limit)
      .map((app) => ({ ...app }));
  }
}
