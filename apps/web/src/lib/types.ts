// Shapes returned by the ApplyTrack API (dates arrive as ISO strings).

export type ApplicationStatus =
  | "WISHLIST"
  | "APPLIED"
  | "ASSESSMENT"
  | "INTERVIEW"
  | "OFFER"
  | "ACCEPTED"
  | "REJECTED"
  | "WITHDRAWN";

export type WorkMode = "ONSITE" | "HYBRID" | "REMOTE";
export type EmploymentType = "INTERNSHIP" | "FULL_TIME" | "PART_TIME" | "CONTRACT";

export type User = {
  id: string;
  email: string;
  name: string;
  createdAt: string;
};

export type AuthResponse = { user: User; token: string };

export type Application = {
  id: string;
  company: string;
  position: string;
  location: string | null;
  workMode: WorkMode;
  employmentType: EmploymentType;
  status: ApplicationStatus;
  source: string | null;
  jobUrl: string | null;
  appliedAt: string | null;
  deadline: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApplicationPage = {
  items: Application[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type StatusChange = {
  id: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  changedAt: string;
};

export type UpcomingDeadline = {
  id: string;
  company: string;
  position: string;
  status: ApplicationStatus;
  deadline: string;
  daysLeft: number;
};

export type Stats = {
  days: number;
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  active: number;
  submitted: number;
  responseRate: number;
  offerRate: number;
  upcomingDeadlines: UpcomingDeadline[];
};

/** Body for create; update sends any subset (null clears a field). */
export type ApplicationInput = {
  company: string;
  position: string;
  location?: string | null;
  workMode?: WorkMode;
  employmentType?: EmploymentType;
  status?: ApplicationStatus;
  source?: string | null;
  jobUrl?: string | null;
  appliedAt?: string | null;
  deadline?: string | null;
  notes?: string | null;
};
