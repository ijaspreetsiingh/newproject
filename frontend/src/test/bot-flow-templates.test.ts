import { describe, expect, it } from "vitest";

import {
  FLOW_TEMPLATES,
  answerPreview,
  compileGraph,
  graphKeywords,
  previewLeadSummary,
  startPreview,
  validateFlowForSave,
} from "@/lib/bot-flow-graph";

const contact = { name: "Ravi", phone: "919999999999", email: "ravi@example.com" };

describe("prebuilt chat flow templates", () => {
  it("has unique ids and categories", () => {
    const ids = FLOW_TEMPLATES.map((template) => template.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(FLOW_TEMPLATES.length).toBeGreaterThanOrEqual(10);
    for (const template of FLOW_TEMPLATES) {
      expect(template.name.trim().length).toBeGreaterThan(2);
      expect(template.category.trim().length).toBeGreaterThan(1);
      expect(template.description.trim().length).toBeGreaterThan(10);
    }
  });

  it("compiles every ready-made template with valid trigger keywords", () => {
    for (const template of FLOW_TEMPLATES) {
      const graph = template.build();
      if (template.id === "blank") continue;
      expect(graphKeywords(graph).length, template.id).toBeGreaterThan(0);
      expect(validateFlowForSave({ name: template.flowName, graph, isActive: true }), template.id).toBeNull();
      const compiled = compileGraph(graph);
      expect(compiled.error, template.id).toBeNull();
      expect(compiled.steps.length, template.id).toBeGreaterThan(1);
    }
  });

  it("starts every template in the preview simulator", () => {
    for (const template of FLOW_TEMPLATES) {
      if (template.id === "blank") continue;
      const compiled = compileGraph(template.build());
      const state = startPreview(compiled.steps, contact);
      expect(state.bubbles.length, template.id).toBeGreaterThan(0);
      expect(state.waiting || state.finished, template.id).toBeTruthy();
    }
  });

  it("routes budget-based leads through the condition branch", () => {
    const template = FLOW_TEMPLATES.find((entry) => entry.id === "hot-lead")!;
    const compiled = compileGraph(template.build());
    expect(compiled.error).toBeNull();
    let state = startPreview(compiled.steps, contact);
    state = answerPreview(state, "150000");
    expect(state.finished).toBe(true);
    expect(previewLeadSummary(state).some((entry) => entry.label === "Tags" && entry.value.includes("Hot lead"))).toBe(true);
  });

  it("includes ready-to-use quotation, invoice, itinerary and package document flows", () => {
    const expected: Record<string, string> = {
      "quotation-doc": "quotation",
      "invoice-doc": "invoice",
      "itinerary-doc": "itinerary",
      "package-doc": "package",
    };
    for (const [id, documentType] of Object.entries(expected)) {
      const template = FLOW_TEMPLATES.find((entry) => entry.id === id);
      expect(template, id).toBeTruthy();
      const compiled = compileGraph(template!.build());
      expect(compiled.error, id).toBeNull();
      const docStep = compiled.steps.find((step) => step.type === "document");
      expect(docStep, id).toBeTruthy();
      expect(docStep?.documentType, id).toBe(documentType);
    }
  });

  it("previews the quotation document flow end to end", () => {
    const template = FLOW_TEMPLATES.find((entry) => entry.id === "quotation-doc")!;
    const compiled = compileGraph(template.build());
    expect(compiled.error).toBeNull();
    let state = startPreview(compiled.steps, contact);
    state = answerPreview(state, "Dubai");
    state = answerPreview(state, "2");
    state = answerPreview(state, "150000");
    expect(state.finished).toBe(true);
    expect(state.bubbles.some((bubble) => bubble.role === "system" && bubble.text.includes("Quotation PDF"))).toBe(true);
    expect(previewLeadSummary(state).some((entry) => entry.label === "Tags" && entry.value.includes("Quotation sent"))).toBe(true);
  });
});
