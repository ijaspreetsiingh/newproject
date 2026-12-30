import { expect, test, type APIRequestContext } from "@playwright/test";

import { signIn } from "./helpers";

/**
 * Critical-path journey: lead → quotation → booking → invoice, plus a voucher
 * and the screens that show them.
 *
 * The browser signs in for real; the writes go through the same API the app
 * calls (cookies + CSRF header), so this exercises CSRF, RBAC, transactional
 * conversions, idempotency replay and the paginated record API end to end
 * against the seeded E2E workspace.
 */

const API_URL = (process.env["E2E_API_URL"] ?? "http://127.0.0.1:4000/api/v1").replace(/\/$/, "");

async function csrfToken(request: APIRequestContext): Promise<string> {
  const response = await request.get(`${API_URL}/auth/csrf`);
  expect(response.ok()).toBeTruthy();
  const payload = (await response.json()) as { data?: { csrfToken?: string } };
  const token = payload.data?.csrfToken ?? "";
  expect(token).not.toBe("");
  return token;
}

async function post(
  request: APIRequestContext,
  token: string,
  path: string,
  data: Record<string, unknown>,
) {
  return request.post(`${API_URL}${path}`, {
    headers: { "x-csrf-token": token },
    data,
  });
}

test.describe("critical path", () => {
  test("lead converts to quotation, booking and invoice; voucher is created", async ({ page }) => {
    test.setTimeout(120_000);
    await signIn(page);
    const token = await csrfToken(page.request);
    const created: Array<{ module: string; id: string }> = [];

    try {
      // 1. Lead
      const leadRes = await post(page.request, token, "/workspace/leads/records", {
        name: "E2E Journey Lead",
        detail: "Dubai family trip",
        destination: "Dubai",
        email: "journey.lead@example.com",
        phone: "9876543210",
        amount: 120000,
        currency: "INR",
        status: "New",
        source: "Website",
      });
      expect(leadRes.status()).toBe(201);
      const lead = ((await leadRes.json()) as { data: { id: string } }).data;
      created.push({ module: "leads", id: lead.id });

      // 2. Lead → Quotation (transactional conversion)
      const quoteKey = crypto.randomUUID();
      const quoteRes = await post(page.request, token, "/conversions", {
        type: "lead-to-quotation",
        sourceId: lead.id,
        idempotencyKey: quoteKey,
      });
      expect(quoteRes.status()).toBe(201);
      const quoteBody = (await quoteRes.json()) as {
        data: { target: { id: string; moduleId: string }; alreadyProcessed: boolean };
      };
      const quote = quoteBody.data.target;
      expect(quote.moduleId).toBe("quotations");
      expect(quoteBody.data.alreadyProcessed).toBe(false);
      created.push({ module: "quotations", id: quote.id });

      // Replaying the same key must return the first result, not a duplicate.
      const replayRes = await post(page.request, token, "/conversions", {
        type: "lead-to-quotation",
        sourceId: lead.id,
        idempotencyKey: quoteKey,
      });
      expect(replayRes.status()).toBe(200);
      const replayBody = (await replayRes.json()) as {
        data: { target: { id: string }; alreadyProcessed: boolean };
      };
      expect(replayBody.data.target.id).toBe(quote.id);
      expect(replayBody.data.alreadyProcessed).toBe(true);

      // 3. Quotation → Booking
      const bookingRes = await post(page.request, token, "/conversions", {
        type: "quotation-to-booking",
        sourceId: quote.id,
        idempotencyKey: crypto.randomUUID(),
      });
      expect(bookingRes.status()).toBe(201);
      const booking = (
        (await bookingRes.json()) as { data: { target: { id: string; moduleId: string } } }
      ).data.target;
      expect(booking.moduleId).toBe("bookings");
      created.push({ module: "bookings", id: booking.id });

      // 4. Booking → Invoice
      const invoiceRes = await post(page.request, token, "/conversions", {
        type: "booking-to-invoice",
        sourceId: booking.id,
        idempotencyKey: crypto.randomUUID(),
      });
      expect(invoiceRes.status()).toBe(201);
      const invoice = (
        (await invoiceRes.json()) as { data: { target: { id: string; moduleId: string } } }
      ).data.target;
      expect(invoice.moduleId).toBe("finance");
      created.push({ module: "finance", id: invoice.id });

      // 5. Voucher against the booking
      const voucherRes = await post(page.request, token, "/workspace/vouchers/records", {
        name: "E2E Journey Lead",
        detail: "Dubai hotel",
        destination: "Dubai",
        email: "journey.lead@example.com",
        phone: "9876543210",
        amount: 45000,
        currency: "INR",
        status: "Draft",
        extra: { voucherType: "Hotel Voucher", bookingId: booking.id },
      });
      expect(voucherRes.status()).toBe(201);
      const voucher = ((await voucherRes.json()) as { data: { id: string } }).data;
      created.push({ module: "vouchers", id: voucher.id });

      // The records are readable through the paginated workspace API.
      const invoiceGet = await page.request.get(
        `${API_URL}/workspace/finance/records/${invoice.id}`,
      );
      expect(invoiceGet.status()).toBe(200);

      // And the screens render for the signed-in user.
      await page.goto("/leads");
      await expect(page.getByText("Manage Leads", { exact: true }).first()).toBeVisible();
      await page.goto("/vouchers");
      await expect(page.getByText("Create Voucher", { exact: true }).first()).toBeVisible();
    } finally {
      // Best-effort cleanup so the E2E workspace stays reusable.
      for (const row of created.reverse()) {
        await page.request.delete(`${API_URL}/workspace/${row.module}/records/${row.id}`, {
          headers: { "x-csrf-token": token },
        });
      }
    }
  });
});
