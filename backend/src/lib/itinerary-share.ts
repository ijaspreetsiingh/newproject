import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { BadRequestError } from "./errors";

export type ItineraryShareClaims = {
  sub: "itinerary-share";
  org: string;
  recordId: string;
};

export const ITINERARY_SHARE_AUDIENCE = "itinerary-share";

export function signItineraryShare(organizationId: string, recordId: string): string {
  return jwt.sign(
    { sub: "itinerary-share", org: organizationId, recordId } satisfies ItineraryShareClaims,
    env.JWT_ACCESS_SECRET,
    { audience: ITINERARY_SHARE_AUDIENCE, expiresIn: "30d" },
  );
}

export function verifyItineraryShare(token: string): ItineraryShareClaims {
  try {
    const claims = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      audience: ITINERARY_SHARE_AUDIENCE,
    }) as ItineraryShareClaims;
    if (claims.sub !== "itinerary-share" || !claims.org || !claims.recordId) {
      throw new Error("wrong token shape");
    }
    return claims;
  } catch {
    throw new BadRequestError("This itinerary link has expired. Ask the travel desk for a new one.");
  }
}
