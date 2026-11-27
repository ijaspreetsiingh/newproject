import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { BadRequestError } from "./errors";

/**
 * A customer-facing quote link carries a signed credential, never the
 * sequential quotation reference. Anyone holding the link can read that one
 * quote for 30 days; guessing another reference is not enough.
 */
export type QuoteShareClaims = {
  sub: "quote-share";
  org: string;
  reference: string;
};

export const QUOTE_SHARE_AUDIENCE = "quote-share";

export function signQuoteShare(organizationId: string, reference: string): string {
  return jwt.sign(
    { sub: "quote-share", org: organizationId, reference } satisfies QuoteShareClaims,
    env.JWT_ACCESS_SECRET,
    { audience: QUOTE_SHARE_AUDIENCE, expiresIn: "30d" },
  );
}

export function verifyQuoteShare(token: string): QuoteShareClaims {
  try {
    const claims = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      audience: QUOTE_SHARE_AUDIENCE,
    }) as QuoteShareClaims;
    if (claims.sub !== "quote-share" || !claims.org || !claims.reference) {
      throw new Error("wrong token shape");
    }
    return claims;
  } catch {
    throw new BadRequestError("This quote link has expired. Ask the travel desk for a new one.");
  }
}
