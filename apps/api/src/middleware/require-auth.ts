import type { RequestHandler } from "express";
import { verifyAccessToken } from "../modules/auth/token";
import { HttpError } from "../utils/http-error";

/**
 * Requires `Authorization: Bearer <token>`.
 * On success sets req.userId; otherwise responds 401.
 */
export const requireAuth: RequestHandler = (req, res, next) => {
  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    res.set("WWW-Authenticate", "Bearer");
    next(new HttpError(401, "Missing bearer token"));
    return;
  }

  try {
    req.userId = verifyAccessToken(token).userId;
    next();
  } catch {
    res.set("WWW-Authenticate", 'Bearer error="invalid_token"');
    next(new HttpError(401, "Invalid or expired token"));
  }
};
