import { randomUUID } from "node:crypto";
import {
  EmailAlreadyExistsError,
  type UserRecord,
  type UserRepository,
} from "../../src/modules/users/user.repository";

/** Test double that behaves like the Prisma repository, including the unique email rule. */
export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, UserRecord>();

  async findByEmail(email: string) {
    return [...this.users.values()].find((user) => user.email === email) ?? null;
  }

  async findById(id: string) {
    return this.users.get(id) ?? null;
  }

  async create(input: { email: string; name: string; passwordHash: string }) {
    if (await this.findByEmail(input.email)) throw new EmailAlreadyExistsError();

    const user: UserRecord = { id: randomUUID(), createdAt: new Date(), ...input };
    this.users.set(user.id, user);
    return user;
  }

  /** Test helper: every stored user. */
  all() {
    return [...this.users.values()];
  }
}
