export type UserRecord = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: Date;
};

/** What the API is allowed to return about a user (never the password hash). */
export type PublicUser = Omit<UserRecord, "passwordHash">;

export type CreateUserInput = {
  email: string;
  name: string;
  passwordHash: string;
};

/** Thrown when creating a user whose email is already registered. */
export class EmailAlreadyExistsError extends Error {
  constructor() {
    super("Email is already registered");
    this.name = "EmailAlreadyExistsError";
  }
}

/**
 * Data access for users. Routes depend on this interface, not on Prisma,
 * so tests can use an in-memory implementation.
 */
export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  /** @throws EmailAlreadyExistsError */
  create(input: CreateUserInput): Promise<UserRecord>;
}

export function toPublicUser(user: UserRecord): PublicUser {
  const { passwordHash: _passwordHash, ...publicUser } = user;
  return publicUser;
}
