import { describe, expect, it } from "vitest";
import { EmailAlreadyExistsError, toPublicUser } from "../../src/modules/users/user.repository";
import { InMemoryUserRepository } from "../fakes/in-memory-user-repository";

describe("user repository contract (in-memory)", () => {
  it("creates and finds a user by email and id", async () => {
    const repo = new InMemoryUserRepository();
    const created = await repo.create({ email: "bram@example.com", name: "Bram", passwordHash: "h" });

    await expect(repo.findByEmail("bram@example.com")).resolves.toEqual(created);
    await expect(repo.findById(created.id)).resolves.toEqual(created);
    await expect(repo.findById("missing")).resolves.toBeNull();
  });

  it("rejects a duplicate email", async () => {
    const repo = new InMemoryUserRepository();
    await repo.create({ email: "bram@example.com", name: "Bram", passwordHash: "h" });

    await expect(
      repo.create({ email: "bram@example.com", name: "Other", passwordHash: "h" }),
    ).rejects.toBeInstanceOf(EmailAlreadyExistsError);
  });
});

describe("toPublicUser", () => {
  it("removes the password hash", () => {
    const user = {
      id: "u1",
      email: "bram@example.com",
      name: "Bram",
      passwordHash: "secret-hash",
      createdAt: new Date(),
    };

    expect(toPublicUser(user)).not.toHaveProperty("passwordHash");
    expect(toPublicUser(user)).toMatchObject({ id: "u1", email: "bram@example.com", name: "Bram" });
  });
});
