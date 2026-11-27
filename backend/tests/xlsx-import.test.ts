import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { workbookToCsv } from "../src/services/import";

/**
 * Agencies export their old system to Excel, so the importer has to read a
 * workbook. The rule: cell values only, first sheet only, commas quoted so the
 * existing CSV importer cannot be fooled by a name like "Mehta, Priya".
 */

async function csvFrom(workbook: ExcelJS.Workbook): Promise<string> {
  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  return workbookToCsv(buffer);
}

describe("workbookToCsv", () => {
  it("reads the heading row and the rows under it", async () => {
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet("Enquiries");
    sheet.addRow(["Name", "Email", "Value"]);
    sheet.addRow(["Priya Mehta", "priya@example.com", 92000]);

    const csv = await csvFrom(book);
    expect(csv.split("\n")).toEqual([
      "Name,Email,Value",
      "Priya Mehta,priya@example.com,92000",
    ]);
  });

  it("quotes a value that contains a comma", async () => {
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet("Enquiries");
    sheet.addRow(["Name", "Notes"]);
    sheet.addRow(["Mehta, Priya", 'Said "maybe", then yes']);

    const csv = await csvFrom(book);
    expect(csv.split("\n")[1]).toBe('"Mehta, Priya","Said ""maybe"", then yes"');
  });

  it("renders a date as the day the importer expects", async () => {
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet("Sheet1");
    sheet.addRow(["Name", "Date"]);
    sheet.addRow(["Priya", new Date("2026-11-14T00:00:00.000Z")]);

    const csv = await csvFrom(book);
    expect(csv.split("\n")[1]).toBe("Priya,2026-11-14");
  });

  it("takes a formula's last computed value, not the formula text", async () => {
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet("Sheet1");
    sheet.addRow(["Name", "Value"]);
    sheet.addRow(["Priya", { formula: "40+2", result: 42 }]);

    const csv = await csvFrom(book);
    expect(csv.split("\n")[1]).toBe("Priya,42");
  });

  it("reads only the first worksheet", async () => {
    const book = new ExcelJS.Workbook();
    book.addWorksheet("First").addRow(["From the first sheet"]);
    book.addWorksheet("Second").addRow(["From the second sheet"]);

    const csv = await csvFrom(book);
    expect(csv).toContain("From the first sheet");
    expect(csv).not.toContain("From the second sheet");
  });

  it("returns empty text for a workbook with no rows", async () => {
    const book = new ExcelJS.Workbook();
    book.addWorksheet("Empty");
    expect(await csvFrom(book)).toBe("");
  });
});
