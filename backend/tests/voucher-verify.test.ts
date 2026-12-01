import { describe, expect, it } from "vitest";
import jwt from "jsonwebtoken";
import { env } from "../src/config/env";
import { signVoucherVerify, verifyVoucherVerify } from "../src/lib/voucher-verify";

describe("voucher verification links", () => {
  it("carries both the voucher and its organisation", () => {
    const token = signVoucherVerify("org_horizon", "rec_vc_2406");
    expect(verifyVoucherVerify(token)).toMatchObject({
      sub: "voucher-verify",
      org: "org_horizon",
      recordId: "rec_vc_2406",
    });
  });

  it("refuses a bare record id — guessing an id must reveal nothing", () => {
    expect(() => verifyVoucherVerify("cmx4bsoll001queccumk1ckmn")).toThrow(/invalid|expired/i);
    expect(() => verifyVoucherVerify("")).toThrow(/invalid|expired/i);
  });

  it("refuses a tampered token", () => {
    const token = signVoucherVerify("org_a", "rec_1");
    expect(() => verifyVoucherVerify(`${token}tampered`)).toThrow(/invalid|expired/i);
  });

  it("refuses a staff access token, even with the right claims", () => {
    // A workspace session token must never double as a public voucher link.
    const staffToken = jwt.sign(
      { sub: "voucher-verify", org: "org_a", recordId: "rec_1" },
      env.JWT_ACCESS_SECRET,
    );
    expect(() => verifyVoucherVerify(staffToken)).toThrow(/invalid|expired/i);
  });
});
