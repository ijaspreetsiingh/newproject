import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { BadRequestError } from "./errors";

/**
 * A printed voucher is checked at a hotel desk that has no workspace session,
 * so the public link carries a signed credential instead of the record id.
 *
 * The token names both the voucher and the organisation that issued it, and
 * every lookup is filtered by both. A guessed record id therefore reveals
 * nothing, and a real voucher id from another agency cannot be opened with a
 * token minted here — the two halves of the credential have to agree.
 */
export type VoucherVerifyClaims = {
  sub: "voucher-verify";
  /** Organisation that issued the voucher. */
  org: string;
  /** The voucher record inside that organisation. */
  recordId: string;
};

export const VOUCHER_VERIFY_AUDIENCE = "voucher-verify";

/**
 * A voucher is usually presented within the season it was issued for, so the
 * link lives a year. Re-issuing a voucher mints a fresh one.
 */
export const VOUCHER_VERIFY_TTL_DAYS = 365;

export function signVoucherVerify(organizationId: string, recordId: string): string {
  return jwt.sign(
    { sub: "voucher-verify", org: organizationId, recordId } satisfies VoucherVerifyClaims,
    env.JWT_ACCESS_SECRET,
    { audience: VOUCHER_VERIFY_AUDIENCE, expiresIn: `${VOUCHER_VERIFY_TTL_DAYS}d` },
  );
}

export function verifyVoucherVerify(token: string): VoucherVerifyClaims {
  try {
    const claims = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      audience: VOUCHER_VERIFY_AUDIENCE,
    }) as VoucherVerifyClaims;
    if (claims.sub !== "voucher-verify" || !claims.org || !claims.recordId) {
      throw new Error("wrong token shape");
    }
    return claims;
  } catch {
    throw new BadRequestError("This voucher verification link is invalid or has expired.");
  }
}
