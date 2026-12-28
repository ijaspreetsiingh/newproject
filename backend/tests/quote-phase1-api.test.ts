import { describe, expect, it } from "vitest";
import request from "supertest";

/**
 * End-to-end Phase 1 quotation flow against a real database:
 * server-side pricing persistence, immutable versions/diff/restore, quote
 * options, public cost redaction and public accept with FX lock + idempotency.
 *
 * Runs only when `TEST_DATABASE_URL` points at a disposable local database.
 */
const testDatabaseUrl = process.env.TEST_DATABASE_URL ?? "";
const canRun = Boolean(testDatabaseUrl) && /@(localhost|127\.0\.0\.1)[:/]/.test(testDatabaseUrl);

if (canRun) {
  process.env.DATABASE_URL = testDatabaseUrl;
  process.env.NODE_ENV = "test";
  process.env.JWT_ACCESS_SECRET =
    process.env.JWT_ACCESS_SECRET ?? "test-access-secret-000000000000000000";
  process.env.JWT_REFRESH_SECRET =
    process.env.JWT_REFRESH_SECRET ?? "test-refresh-secret-000000000000000000";
  process.env.SEED_ON_START = "false";
}

describe.skipIf(!canRun)("Phase 1 quotation pricing, versions and public acceptance", () => {
  it("persists server pricing, keeps immutable versions, restores, and locks FX on accept", async () => {
    const { createApp } = await import("../src/app");
    const { prisma } = await import("../src/lib/prisma");
    const { signQuoteShare } = await import("../src/lib/quote-share");
    const {
      createQuoteOption,
      listQuoteOptions,
      compareQuoteOptions,
      priceQuotationItems,
      replaceBaseLineItemsInTx,
    } = await import("../src/services/quote-options");
    const {
      createQuotationVersionInTx,
      listQuotationVersions,
      getQuotationVersion,
      diffQuotationVersions,
      restoreQuotationVersion,
    } = await import("../src/services/quote-versions");

    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const organization = await prisma.organization.create({
      data: {
        name: `Quote test ${suffix}`,
        slug: `quote-test-${suffix}`,
        gstin: "27ABCDE1234F1Z5",
        currency: "INR",
        settings: JSON.stringify({ stateCode: "27", fxRates: { USD: 85 } }),
      },
    });
    const organizationId = organization.id;
    let app: ReturnType<typeof createApp> | null = null;

    try {
      const supplier = await prisma.supplier.create({
        data: { organizationId, name: "Lakeview Resorts", category: "hotel", city: "Udaipur" },
      });
      const hotelRate = await prisma.hotelRate.create({
        data: {
          organizationId,
          hotelName: "Lakeview Resorts",
          city: "Udaipur",
          roomType: "Deluxe",
          mealPlan: "CP",
          season: "Summer",
          seasonFrom: "04-01",
          seasonTo: "06-30",
          validFrom: "2026-01-01",
          validTo: "2026-12-31",
          costPrice: 4000,
          sellingPrice: 5000, // derived markup = 25%
          cancellation: "Free cancellation up to 48h",
          supplierName: "Lakeview Resorts",
          supplierId: supplier.id,
          mealSupplements: JSON.stringify({ MAP: 1000 }),
        },
      });

      const reference = `QT-P1-${suffix}`;
      const rawExtra = {
        scope: "DOMESTIC",
        buyerGstin: "27ABCDE1234F1Z5",
        quoteItems: [
          {
            label: "Lakeview Deluxe",
            qty: 2,
            productType: "HOTEL",
            sourceType: "hotel_rate",
            sourceId: hotelRate.id,
            meta: {
              checkIn: "2026-05-10",
              checkOut: "2026-05-12",
              mealPlan: "MAP",
              pax: 2,
            },
          },
        ],
      };
      const record = await prisma.record.create({
        data: {
          organizationId,
          moduleId: "quotations",
          reference,
          name: `Quote ${suffix}`,
          status: "Sent",
          currency: "USD",
          pax: 2,
          extra: JSON.stringify(rawExtra),
        },
      });

      // 1. Server-side pricing on save: cost-up line, derived markup, meal
      // supplement, GST split and persisted columns.
      const priced = await priceQuotationItems({
        organizationId,
        record: { currency: record.currency, pax: record.pax, extra: record.extra },
        rawItems: rawExtra.quoteItems,
      });
      expect(priced).toBeTruthy();
      expect(priced!.priced).toHaveLength(1);
      const line = priced!.priced[0];
      // net = 4000×2 + supplement(1000×2 pax×2 nights = 4000) = 12000
      // markup = 25% of 12000 = 3000 → taxable 15000; GST 5% = 750 (intra split)
      expect(line.supplierNetCost).toBe(4000);
      expect(line.markupType).toBe("PERCENT");
      expect(line.markupValue).toBe(25);
      expect(line.markupAmount).toBe(3000);
      expect(line.taxableValue).toBe(15000);
      expect(line.taxRate).toBe(5);
      expect(line.cgst).toBe(375);
      expect(line.sgst).toBe(375);
      expect(line.igst).toBe(0);
      expect(line.tcsAmount).toBe(0);
      expect(line.totalAmount).toBe(15750);
      expect(priced!.totals.total).toBe(15750);
      expect(priced!.extraPatch.pricing).toMatchObject({
        supplierNet: 12000,
        markup: 3000,
        taxable: 15000,
        gst: 750,
        total: 15750,
      });

      const v1 = await prisma.$transaction(async (tx) => {
        const mergedExtra = { ...rawExtra, ...priced!.extraPatch };
        delete (mergedExtra as Record<string, unknown>)["versions"];
        await tx.record.update({
          where: { id: record.id },
          data: { amount: priced!.totals.total, extra: JSON.stringify(mergedExtra) },
        });
        await replaceBaseLineItemsInTx(tx, {
          organizationId,
          recordId: record.id,
          priced: priced!.priced,
        });
        return createQuotationVersionInTx(tx, {
          organizationId,
          recordId: record.id,
          label: "Initial quote",
          createdByName: "Test",
        });
      });
      expect(v1.version).toBe(1);
      expect(v1.isCurrent).toBe(true);
      expect(v1.total).toBe(15750);
      const v1WithSnapshot = await getQuotationVersion(organizationId, record.id, 1);
      expect(v1WithSnapshot.snapshot?.lineItems).toHaveLength(1);
      expect(v1WithSnapshot.snapshot?.lineItems[0].supplierNetCost).toBe(4000);

      const persistedLines = await prisma.recordLineItem.findMany({
        where: { organizationId, recordId: record.id, optionId: null },
      });
      expect(persistedLines).toHaveLength(1);
      expect(persistedLines[0]).toMatchObject({
        supplierNetCost: 4000,
        markupType: "PERCENT",
        markupValue: 25,
        markupAmount: 3000,
        taxableValue: 15000,
        cgst: 375,
        sgst: 375,
        igst: 0,
        tcsAmount: 0,
        totalAmount: 15750,
      });
      const lineMeta = JSON.parse(persistedLines[0].meta) as Record<string, unknown>;
      expect(lineMeta["mealSupplementTotal"]).toBe(4000);
      expect(lineMeta["validity"]).toMatchObject({ status: "valid", validForStay: true });

      // 2. Options composer: priced on the server and persisted with totals.
      const luxury = await createQuoteOption({
        organizationId,
        recordId: record.id,
        input: {
          name: "Luxury",
          isRecommended: true,
          lines: [
            {
              description: "Luxury suite",
              quantity: 1,
              productType: "HOTEL",
              supplierNetCost: 6000,
              markupType: "PERCENT",
              markupValue: 50,
            },
          ],
        },
        createdByName: "Test",
      });
      expect(luxury.name).toBe("Luxury");
      expect(luxury.supplierNetTotal).toBe(6000);
      expect(luxury.markupTotal).toBe(3000);
      expect(luxury.taxableTotal).toBe(9000);
      expect(luxury.gstTotal).toBe(450);
      expect(luxury.total).toBe(9450);
      expect(luxury.lines).toHaveLength(1);

      const optionsWithCosts = await listQuoteOptions(organizationId, record.id, true);
      const optionsPublic = await listQuoteOptions(organizationId, record.id, false);
      expect(optionsWithCosts).toHaveLength(1);
      expect(optionsPublic[0]).not.toHaveProperty("supplierNetTotal");
      expect(optionsPublic[0]).not.toHaveProperty("markupTotal");
      const comparison = await compareQuoteOptions({
        organizationId,
        recordId: record.id,
        includeCosts: false,
      });
      expect(comparison.recommendedOptionId).toBe(luxury.id);

      const versionsAfterOption = await listQuotationVersions(organizationId, record.id);
      expect(versionsAfterOption).toHaveLength(2);
      expect(versionsAfterOption[0].version).toBe(2);
      expect(versionsAfterOption[0].isCurrent).toBe(true);
      expect(versionsAfterOption[1].isCurrent).toBe(false);

      // 3. Diff and restore (append-only: restoring v1 creates v3).
      const diff = await diffQuotationVersions(organizationId, record.id, 1, 2);
      expect(diff.options.added).toEqual(["Luxury"]);
      expect(diff.fromVersion).toBe(1);
      expect(diff.toVersion).toBe(2);

      const v1Full = await getQuotationVersion(organizationId, record.id, 1);
      expect(v1Full.snapshot?.options).toHaveLength(0);

      const restored = await restoreQuotationVersion({
        organizationId,
        recordId: record.id,
        version: 1,
        createdByName: "Test",
      });
      expect(restored.restoredFrom).toBe(1);
      expect(restored.version.version).toBe(3);
      expect(restored.version.label).toContain("Restored from v1");
      const afterRestore = await prisma.record.findUniqueOrThrow({ where: { id: record.id } });
      expect(Number(afterRestore.amount)).toBe(15750);
      expect(
        await prisma.quoteOption.count({ where: { organizationId, recordId: record.id } }),
      ).toBe(0);
      expect(
        await prisma.recordLineItem.count({
          where: { organizationId, recordId: record.id, optionId: null },
        }),
      ).toBe(1);

      // Restoring v2 brings the recommended option back as v4.
      const restoredOption = await restoreQuotationVersion({
        organizationId,
        recordId: record.id,
        version: 2,
        createdByName: "Test",
      });
      expect(restoredOption.version.version).toBe(4);
      const allVersions = await listQuotationVersions(organizationId, record.id);
      expect(allVersions).toHaveLength(4);
      expect(allVersions.filter((entry) => entry.isCurrent)).toHaveLength(1);
      // Restore recreates rows, so the option gets a fresh id.
      const restoredLuxury = await prisma.quoteOption.findFirstOrThrow({
        where: { organizationId, recordId: record.id },
      });
      expect(restoredLuxury.name).toBe("Luxury");
      expect(Number(restoredLuxury.total)).toBe(9450);

      // 4. Public link: costs are redacted, accept locks FX and is idempotent.
      app = createApp();
      const token = signQuoteShare(organizationId, reference);
      const publicGet = await request(app).get(
        `/api/v1/public/quote/${encodeURIComponent(token)}`,
      );
      expect(publicGet.status).toBe(200);
      expect(publicGet.body.data.canRespond).toBe(true);
      expect(publicGet.body.data.options).toHaveLength(1);
      const publicOption = publicGet.body.data.options[0] as Record<string, unknown>;
      expect(publicOption["name"]).toBe("Luxury");
      expect(publicOption["total"]).toBe(9450);
      expect(publicOption).not.toHaveProperty("supplierNetTotal");
      expect(publicOption).not.toHaveProperty("markupTotal");
      const publicLines = publicOption["lines"] as Record<string, unknown>[];
      expect(publicLines[0]).not.toHaveProperty("supplierNetCost");
      expect(publicLines[0]).not.toHaveProperty("markupAmount");
      expect(publicLines[0]).not.toHaveProperty("supplierId");
      const publicBaseLines = publicGet.body.data.lineItems as Record<string, unknown>[];
      expect(publicBaseLines[0]).not.toHaveProperty("supplierNetCost");

      // Comment keeps the quotation open.
      const comment = await request(app)
        .post(`/api/v1/public/quote/${encodeURIComponent(token)}/respond`)
        .send({ decision: "comment", comment: "Can we add airport transfer?" });
      expect(comment.status).toBe(200);
      expect(comment.body.data.decision).toBe("comment");
      expect(comment.body.data.status).toBe("Sent");
      const afterComment = await prisma.record.findUniqueOrThrow({ where: { id: record.id } });
      expect(afterComment.status).toBe("Sent");
      const commentExtra = JSON.parse(afterComment.extra) as Record<string, unknown>;
      expect(commentExtra["customerComment"]).toMatchObject({
        comment: "Can we add airport transfer?",
      });

      // Accept chooses the recommended option and locks USD → INR @ 85.
      const accept = await request(app)
        .post(`/api/v1/public/quote/${encodeURIComponent(token)}/respond`)
        .send({ decision: "accept", optionId: restoredLuxury.id });
      expect(accept.status).toBe(200);
      expect(accept.body.data).toMatchObject({
        status: "Accepted",
        decision: "accept",
        optionId: restoredLuxury.id,
        optionName: "Luxury",
        quoteFxRate: 85,
        baseCurrencyTotal: 803250, // 9450 × 85
        currency: "USD",
        total: 9450,
        idempotent: false,
      });
      expect(accept.body.data.version.version).toBe(5);

      const acceptedRecord = await prisma.record.findUniqueOrThrow({ where: { id: record.id } });
      expect(acceptedRecord.status).toBe("Accepted");
      expect(acceptedRecord.acceptedOptionId).toBe(restoredLuxury.id);
      expect(Number(acceptedRecord.quoteFxRate)).toBe(85);
      expect(Number(acceptedRecord.baseCurrencyTotal)).toBe(803250);
      expect(acceptedRecord.acceptedVersionId).toBe(accept.body.data.version.id);
      expect(acceptedRecord.acceptedAt).toBeInstanceOf(Date);
      const acceptedOption = await prisma.quoteOption.findUniqueOrThrow({
        where: { id: restoredLuxury.id },
      });
      expect(acceptedOption.status).toBe("accepted");

      // Repeating accept (double-click) is idempotent and does not re-lock or
      // create another version.
      const repeated = await request(app)
        .post(`/api/v1/public/quote/${encodeURIComponent(token)}/respond`)
        .send({ decision: "accept", optionId: restoredLuxury.id });
      expect(repeated.status).toBe(200);
      expect(repeated.body.data.idempotent).toBe(true);
      expect(repeated.body.data.quoteFxRate).toBe(85);
      expect(repeated.body.data.baseCurrencyTotal).toBe(803250);
      expect(
        await prisma.quotationVersion.count({ where: { organizationId, recordId: record.id } }),
      ).toBe(5);

      // A later decline conflicts with the acceptance.
      const decline = await request(app)
        .post(`/api/v1/public/quote/${encodeURIComponent(token)}/respond`)
        .send({ decision: "decline" });
      expect(decline.status).toBe(409);

      // The public page no longer allows responding.
      const publicAfter = await request(app).get(
        `/api/v1/public/quote/${encodeURIComponent(token)}`,
      );
      expect(publicAfter.body.data.status).toBe("Accepted");
      expect(publicAfter.body.data.canRespond).toBe(false);
      expect(publicAfter.body.data.acceptedOptionId).toBe(restoredLuxury.id);
    } finally {
      await prisma.organization.delete({ where: { id: organizationId } });
      await prisma.$disconnect();
    }
  }, 120000);
});
