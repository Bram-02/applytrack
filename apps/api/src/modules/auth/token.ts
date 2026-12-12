import jwt, { type SignOptions } from "jsonwebtoken";
import { config } from "../../config";

const ISSUER = "applytrack-api";
const ALGORITHM = "HS256";

/** Creates a signed access token for a user. The user id is stored in `sub`. */
export function signAccessToken(userId: string): string {
  return jwt.sign({}, config.JWT_SECRET, {
    subject: userId,
    issuer: ISSUER,
    algorithm: ALGORITHM,
    expiresIn: config.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  });
}

/**
 * Verifies signature, algorithm, issuer and expiry.
 * Throws if the token is invalid in any way.
 */
export function verifyAccessToken(token: string): { userId: string } {
  const payload = jwt.verify(token, config.JWT_SECRET, {
    issuer: ISSUER,
    algorithms: [ALGORITHM],
  });

  if (typeof payload === "string" || !payload.sub) {
    throw new Error("Invalid token payload");
  }

  return { userId: payload.sub };
}
