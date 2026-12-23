import { describe, expect, it } from "vitest";
import { compileBotGraph } from "../src/services/bot-flow-graph";

const graphWithDocument = (documentType: string) => ({
  nodes: [
    { id: "start", type: "trigger", data: { keywords: "quotation" } },
    {
      id: "q-destination",
      type: "question",
      data: { text: "Destination?", field: "destination", validation: "text" },
    },
    {
      id: "doc",
      type: "document",
      data: { documentType, text: "Aapka document attach hai." },
    },
  ],
  edges: [
    { source: "start", target: "q-destination", sourceHandle: "default" },
    { source: "q-destination", target: "doc", sourceHandle: "default" },
  ],
});

describe("WhatsApp flow document steps", () => {
  it("compiles a document step with its type and caption", () => {
    const steps = compileBotGraph(graphWithDocument("quotation"));
    expect(steps).toHaveLength(2);
    expect(steps[1]).toMatchObject({
      id: "doc",
      type: "document",
      documentType: "quotation",
      text: "Aapka document attach hai.",
    });
  });

  it("accepts all four generated document types", () => {
    for (const documentType of ["quotation", "invoice", "itinerary", "package"]) {
      const steps = compileBotGraph(graphWithDocument(documentType));
      expect(steps[1]?.documentType).toBe(documentType);
    }
  });

  it("rejects an unknown document type", () => {
    expect(() => compileBotGraph(graphWithDocument("receipt"))).toThrow(/Unknown document type/);
  });
});
