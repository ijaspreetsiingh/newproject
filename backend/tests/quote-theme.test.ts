import { describe, expect, it } from "vitest";
import { QUOTE_THEMES, quoteTheme } from "../src/services/quotation-pdf";

/**
 * A theme only changes colours. The rule worth testing: a known key resolves to
 * itself, and anything else resolves to Classic instead of breaking the PDF.
 */

describe("quoteTheme", () => {
  it("resolves every published theme by its key", () => {
    for (const theme of QUOTE_THEMES) {
      expect(quoteTheme(theme.key).key).toBe(theme.key);
    }
  });

  it("is case and whitespace tolerant", () => {
    expect(quoteTheme("  Sunset ").key).toBe("sunset");
    expect(quoteTheme("OCEAN").key).toBe("ocean");
  });

  it("falls back to Classic for anything unknown", () => {
    expect(quoteTheme("neon").key).toBe("classic");
    expect(quoteTheme(undefined).key).toBe("classic");
    expect(quoteTheme(null).key).toBe("classic");
    expect(quoteTheme(42).key).toBe("classic");
  });

  it("ships at least five designs, each with real colours", () => {
    expect(QUOTE_THEMES.length).toBeGreaterThanOrEqual(5);
    for (const theme of QUOTE_THEMES) {
      expect(theme.accent).toMatch(/^#[0-9a-f]{6}$/i);
      expect(theme.band).toMatch(/^#[0-9a-f]{6}$/i);
      expect(theme.onAccent).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});
