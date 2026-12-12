import type {
  CreateApplicationInput,
  ListApplicationsQuery,
  UpdateApplicationInput,
} from "./application.schemas";
import type {
  ApplicationRecord,
  ApplicationStatus,
  StatusChangeRecord,
} from "./application.types";

export type ApplicationPage = {
  items: ApplicationRecord[];
  total: number;
};

/**
 * Data access for applications. Every method is scoped to a user:
 * an application owned by someone else behaves exactly like a missing one.
 */
export interface ApplicationRepository {
  /** Creates the application and records its initial status in the history. */
  create(userId: string, input: CreateApplicationInput): Promise<ApplicationRecord>;
  findById(userId: string, id: string): Promise<ApplicationRecord | null>;
  list(userId: string, query: ListApplicationsQuery): Promise<ApplicationPage>;
  update(userId: string, id: string, input: UpdateApplicationInput): Promise<ApplicationRecord | null>;
  delete(userId: string, id: string): Promise<boolean>;
  /** Changes the stage and records it; a no-op when the status is unchanged. */
  changeStatus(userId: string, id: string, status: ApplicationStatus): Promise<ApplicationRecord | null>;
  /** Status changes oldest first, or null when the application is not found. */
  history(userId: string, id: string): Promise<StatusChangeRecord[] | null>;
  countByStatus(userId: string): Promise<Record<ApplicationStatus, number>>;
  /** Open applications with a deadline in [from, to], soonest first. */
  upcomingDeadlines(userId: string, from: Date, to: Date, limit: number): Promise<ApplicationRecord[]>;
}
