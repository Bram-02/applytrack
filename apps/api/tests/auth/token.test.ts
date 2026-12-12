import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";
import { config } from "../../src/config";
import { signAccessToken, verifyAccessToken } from "../../src/modules/auth/token";

describe("access tokens", () => {
  it("round-trips the user id", () => {
    const token = signAccessToken("user_123");

    expect(verifyAccessToken(token)).toEqual({ userId: "user_123" });
  });

  it("rejects a token signed with another secret", () => {
    const forged = jwt.sign({}, "another-secret-that-is-long-enough-123", {
      subject: "user_123",
      issuer: "applytrack-api",
    });

    expect(() => verifyAccessToken(forged)).toThrow();
  });

  it("rejects an expired token", () => {
    const expired = jwt.sign({ exp: Math.floor(Date.now() / 1000) - 60 }, config.JWT_SECRET, {
      subject: "user_123",
      issuer: "applytrack-api",
    });

    expect(() => verifyAccessToken(expired)).toThrow(/expired/);
  });

  it("rejects a token from another issuer", () => {
    const other = jwt.sign({}, config.JWT_SECRET, { subject: "user_123", issuer: "someone-else" });

    expect(() => verifyAccessToken(other)).toThrow();
  });

  it("rejects an unsigned token (alg: none)", () => {
    const unsigned = jwt.sign({}, "", {
      subject: "user_123",
      issuer: "applytrack-api",
      algorithm: "none",
    });

    expect(() => verifyAccessToken(unsigned)).toThrow();
  });
});
