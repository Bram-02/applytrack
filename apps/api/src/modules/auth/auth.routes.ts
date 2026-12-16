import { Router } from "express";
import { authAttempts } from "../../lib/metrics";
import { authRateLimiter } from "../../middleware/rate-limit";
import { requireAuth } from "../../middleware/require-auth";
import { HttpError } from "../../utils/http-error";
import {
  EmailAlreadyExistsError,
  toPublicUser,
  type UserRepository,
} from "../users/user.repository";
import { loginSchema, registerSchema } from "./auth.schemas";
import { hashPassword, verifyPassword } from "./password";
import { signAccessToken } from "./token";

export type AuthDeps = {
  users: UserRepository;
};

// Compared against when the email does not exist, so a failed login takes
// about the same time either way (attackers cannot probe which emails exist).
let dummyHash: Promise<string> | undefined;
function getDummyHash() {
  dummyHash ??= hashPassword("timing-safe-dummy-password");
  return dummyHash;
}

export function authRouter({ users }: AuthDeps): Router {
  const router = Router();
  const limiter = authRateLimiter();

  router.post("/register", limiter, async (req, res) => {
    const input = registerSchema.parse(req.body);
    const passwordHash = await hashPassword(input.password);

    try {
      const user = await users.create({ email: input.email, name: input.name, passwordHash });
      authAttempts.inc({ action: "register", result: "success" });
      res.status(201).json({ user: toPublicUser(user), token: signAccessToken(user.id) });
    } catch (err) {
      if (err instanceof EmailAlreadyExistsError) {
        authAttempts.inc({ action: "register", result: "email_taken" });
        throw new HttpError(409, "Email is already registered");
      }
      throw err;
    }
  });

  router.post("/login", limiter, async (req, res) => {
    const input = loginSchema.parse(req.body);
    const user = await users.findByEmail(input.email);

    const passwordMatches = await verifyPassword(
      input.password,
      user?.passwordHash ?? (await getDummyHash()),
    );

    // Same message for "no such user" and "wrong password"
    if (!user || !passwordMatches) {
      authAttempts.inc({ action: "login", result: "failure" });
      throw new HttpError(401, "Invalid email or password");
    }

    authAttempts.inc({ action: "login", result: "success" });
    res.json({ user: toPublicUser(user), token: signAccessToken(user.id) });
  });

  // Current user, used by the frontend to restore a session from a stored token.
  router.get("/me", requireAuth, async (req, res) => {
    const user = await users.findById(req.userId!);

    // Valid token but the account no longer exists
    if (!user) throw new HttpError(401, "User no longer exists");

    res.json({ user: toPublicUser(user) });
  });

  return router;
}
