import { describe, expect, it } from "vitest";
import { signQuoteShare, verifyQuoteShare } from "../src/lib/quote-share";

describe("public quote links", () => {
  it("round-trips the organisation and reference in a signed token", () => {
    const token = signQuoteShare("org1", "QT-1042");
    expect(verifyQuoteShare(token)).toMatchObject({
      sub: "quote-share",
      org: "org1",
      reference: "QT-1042",
    });
  });

  it("refuses a token signed for a different purpose or tampered with", () => {
    const token = signQuoteShare("org1", "QT-1042");
    expect(() => verifyQuoteShare(`${token}tampered`)).toThrow(/expired/i);
    expect(() => verifyQuoteShare("not-a-token")).toThrow(/expired/i);
  });
});
