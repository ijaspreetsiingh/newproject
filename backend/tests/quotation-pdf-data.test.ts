import { describe, expect, it } from "vitest";
import {
  quotationPdfItems,
  quotationPdfPlanDays,
} from "../src/services/quotation-pdf";
import { invoicePdfItems } from "../src/services/invoice-pdf";

describe("quotation PDF data adapters", () => {
  it("reads the frontend line-item shape and applies its discount before tax", () => {
    expect(
      quotationPdfItems({
        items: [
          {
            desc: "Hotel",
            qty: 2,
            rate: 5000,
            discount: 5,
            tax: 12,
          },
        ],
      }),
    ).toEqual([{ label: "Hotel", qty: 2, rate: 4750, gstRate: 12 }]);
  });

  it("prefers canonical PDF items when both shapes exist", () => {
    expect(
      quotationPdfItems({
        quoteItems: [{ label: "Flight", qty: 1, rate: 12000, gstRate: 5 }],
        items: [{ desc: "Old line", qty: 1, rate: 1 }],
      }),
    ).toEqual([{ label: "Flight", qty: 1, rate: 12000, gstRate: 5 }]);
  });

  it("includes itinerary descriptions and activities in the PDF plan", () => {
    expect(
      quotationPdfPlanDays({
        itineraryDays: [
          {
            title: "Day 1",
            desc: "Arrive in Port Blair",
            activities: ["Cellular Jail"],
            meals: "Breakfast",
          },
        ],
      }),
    ).toEqual([
      {
        title: "Day 1",
        detail: "Arrive in Port Blair · Activities: Cellular Jail · Meals: Breakfast",
      },
    ]);
  });

  it("reads saved invoice lines from the workspace record format", () => {
    expect(
      invoicePdfItems({
        items: [
          {
            desc: "Airport transfer",
            hsn: "996412",
            qty: 2,
            rate: 2500,
            disc: 10,
            tax: 5,
          },
        ],
      }),
    ).toEqual([
      {
        label: "Airport transfer",
        hsn: "996412",
        qty: 2,
        rate: 2250,
        gstRate: 5,
      },
    ]);
  });
});
