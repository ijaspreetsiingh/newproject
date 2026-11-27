import { describe, expect, it } from "vitest";
import { leadAttribution } from "../src/services/attribution";

describe("lead attribution", () => {
  it("calls an ad click by its platform, not 'Website'", () => {
    expect(leadAttribution({ utmSource: "facebook" }).source).toBe("Facebook ads");
    expect(leadAttribution({ utmSource: "instagram", utmMedium: "cpc" }).source).toBe(
      "Instagram ads",
    );
    expect(leadAttribution({ source: "Google Ads" }).source).toBe("Google ads");
  });

  it("keeps the campaign details the visitor actually sent", () => {
    const result = leadAttribution({
      utmSource: "google",
      utmMedium: "cpc",
      utmCampaign: "goa-summer",
      utmTerm: "beach",
      utmContent: "ad-2",
    });
    expect(result.details).toEqual({
      utmSource: "google",
      utmMedium: "cpc",
      utmCampaign: "goa-summer",
      utmTerm: "beach",
      utmContent: "ad-2",
    });
  });

  it("says Website when nobody sent a source and never invents a campaign", () => {
    expect(leadAttribution({})).toEqual({ source: "Website", details: {} });
    expect(leadAttribution({ utmCampaign: "spring" }).source).toBe("Website");
  });
});
