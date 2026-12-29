import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";

const ROUNDS = 12;

/**
 * Cryptographically random temporary password handed to an admin once (team
 * invite / password reset). Mixed case, digit and symbol so it satisfies the
 * password policy without predictable Math.random() suffixes.
 */
export function generateTemporaryPassword(prefix = "Td"): string {
  return `${prefix}!${randomBytes(9).toString("base64url")}9a`;
}

export const hashPassword = (plain: string): Promise<string> => bcrypt.hash(plain, ROUNDS);

export const verifyPassword = (plain: string, hash: string): Promise<boolean> =>
  bcrypt.compare(plain, hash);

/** Very small strength check used by register / reset-password. */
export function assertStrongEnough(password: string): void {
  if (password.length < 8) {
    throw new Error("Password must be at least 8 characters long");
  }
}
