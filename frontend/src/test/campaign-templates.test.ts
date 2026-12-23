import { describe, expect, it } from "vitest";

import {
  CHANNEL_OPTIONS,
  PREBUILT_TEMPLATES,
  TEMPLATE_VARIABLES,
  apiChannelFor,
  fillTemplate,
  prebuiltTemplatesFor,
  smsSegments,
  templateVariables,
} from "@/lib/campaign-templates";

describe("campaign templates", () => {
  it("has unique ids and ready-made templates for every campaign channel", () => {
    const ids = PREBUILT_TEMPLATES.map((template) => template.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(prebuiltTemplatesFor("whatsapp").length).toBeGreaterThanOrEqual(6);
    expect(prebuiltTemplatesFor("sms").length).toBeGreaterThanOrEqual(4);
    expect(prebuiltTemplatesFor("email").length).toBeGreaterThanOrEqual(5);
    expect(new Set(PREBUILT_TEMPLATES.map((template) => template.id)).size).toBe(
      PREBUILT_TEMPLATES.length,
    );
  });

  it("keeps WhatsApp and Email libraries separate", () => {
    const whatsappIds = new Set(prebuiltTemplatesFor("whatsapp").map((template) => template.id));
    for (const template of prebuiltTemplatesFor("email")) {
      expect(whatsappIds.has(template.id)).toBe(false);
      expect(template.subject?.trim().length, template.id).toBeGreaterThan(0);
    }
    for (const template of prebuiltTemplatesFor("sms")) {
      expect(whatsappIds.has(template.id)).toBe(false);
    }
  });

  it("uses only supported variables and fills every one with sample values", () => {
    const supported = new Set<string>(TEMPLATE_VARIABLES);
    for (const template of PREBUILT_TEMPLATES) {
      expect(template.name.trim().length, template.id).toBeGreaterThan(2);
      expect(template.description.trim().length, template.id).toBeGreaterThan(10);
      expect(template.body.trim().length, template.id).toBeGreaterThan(10);
      const vars = templateVariables(template.body);
      for (const variable of vars) {
        expect(supported.has(variable), `${template.id}: ${variable}`).toBe(true);
      }
      const rendered = fillTemplate(template.body);
      expect(rendered, template.id).not.toMatch(/\{\{[^}]+\}\}/);
      if (template.subject) {
        expect(fillTemplate(template.subject), template.id).not.toMatch(/\{\{[^}]+\}\}/);
      }
    }
  });

  it("detects variables once, even with extra whitespace", () => {
    expect(templateVariables("Hi {{name}}, {{ name }} and {{destination}} — {{name}}")).toEqual([
      "name",
      "destination",
    ]);
    expect(fillTemplate("Hi {{ name }}", { name: "Ravi" })).toBe("Hi Ravi");
  });

  it("maps UI channels to the MessageTemplate channel stored by the backend", () => {
    expect(CHANNEL_OPTIONS.map((option) => option.value)).toEqual(["whatsapp", "sms", "email"]);
    expect(apiChannelFor("whatsapp")).toBe("WhatsApp");
    expect(apiChannelFor("sms")).toBe("SMS");
    expect(apiChannelFor("email")).toBe("Email");
  });

  it("counts SMS billing segments for ASCII and Unicode messages", () => {
    expect(smsSegments("a".repeat(160))).toBe(1);
    expect(smsSegments("a".repeat(161))).toBe(2);
    expect(smsSegments("नमस्ते")).toBe(1);
    expect(smsSegments("नमस्ते".repeat(20))).toBeGreaterThan(1);
  });
});
