import { describe, expect, it } from "vitest";
import { personalize, templateParametersFor, type AudienceMember } from "../src/services/campaigns";

const member: AudienceMember = {
  id: "rec-1",
  reference: "LD-1042",
  name: "Rahul Sharma",
  email: "rahul@example.com",
  phone: "+91 98765 43210",
  status: "New",
  destination: "Bali",
  date: "15-20 Jan",
  amount: 24999,
  currency: "INR",
};

describe("campaign personalization", () => {
  it("replaces every supported variable from the CRM record", () => {
    const body =
      "Hi {{name}}, your {{destination}} trip for {{dates}} (ref {{reference}}) costs {{price}} / {{amount}}. Contact {{phone}} or {{email}}. Valid till {{expiry}}.";
    expect(personalize(body, member)).toBe(
      "Hi Rahul Sharma, your Bali trip for 15-20 Jan (ref LD-1042) costs ₹24,999 / ₹24,999. Contact +91 98765 43210 or rahul@example.com. Valid till this week.",
    );
  });

  it("accepts placeholders written with spaces and keeps unknown placeholders", () => {
    expect(personalize("Hi {{ name }}, {{unknown}}", member)).toBe("Hi Rahul Sharma, {{unknown}}");
  });

  it("falls back gracefully when the record has no destination, dates or amount", () => {
    const bare: AudienceMember = {
      ...member,
      name: "",
      destination: "",
      date: "",
      amount: 0,
      currency: "",
    };
    expect(personalize("Hi {{name}}, {{destination}} {{dates}} {{price}}", bare)).toBe(
      "Hi there, your trip your preferred dates a special price",
    );
  });

  it("uses a non-INR currency when the record carries one", () => {
    expect(personalize("{{price}}", { ...member, amount: 500, currency: "USD" })).toBe("USD 500");
  });

  it("builds WhatsApp template parameters in placeholder order", () => {
    expect(
      templateParametersFor("Hi {{name}}, {{destination}} from {{price}} ({{reference}})", member),
    ).toEqual(["Rahul Sharma", "Bali", "₹24,999", "LD-1042"]);
    expect(templateParametersFor("Hi {{1}}, ref {{2}}", member)).toEqual([
      "Rahul Sharma",
      "LD-1042",
    ]);
  });
});
