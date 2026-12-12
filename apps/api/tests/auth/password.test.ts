import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../../src/modules/auth/password";

describe("password hashing", () => {
  it("never stores the plain password", async () => {
    const hash = await hashPassword("s3cret-password");

    expect(hash).not.toContain("s3cret-password");
    expect(hash).toMatch(/^\$2[aby]\$/); // bcrypt format
  });

  it("uses a unique salt for each hash", async () => {
    const [a, b] = await Promise.all([hashPassword("same-password"), hashPassword("same-password")]);

    expect(a).not.toBe(b);
  });

  it("verifies the correct password and rejects a wrong one", async () => {
    const hash = await hashPassword("correct-horse");

    await expect(verifyPassword("correct-horse", hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong-horse", hash)).resolves.toBe(false);
  });
});
