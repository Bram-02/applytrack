import bcrypt from "bcryptjs";
import { config } from "../../config";

/** Hashes a plain-text password with bcrypt (salt is generated per password). */
export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, config.BCRYPT_ROUNDS);
}

/** Compares a plain-text password with a stored bcrypt hash in constant time. */
export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
