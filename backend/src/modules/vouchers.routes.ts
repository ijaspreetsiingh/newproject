import PDFDocument from "pdfkit";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/http";
import { NotFoundError } from "../lib/errors";
import { requirePermission } from "../middlewares/rbac";
import { readDataset } from "../services/org-dataset";
import { createDatasetRouter } from "./dataset.routes";

type Voucher = {
  id: number;
  no: string;
  type: string;
  status: string;
  customer: string;
  contact: string;
  lead: string;
  property: string;
  dates: string;
  amount: number;
  balance: number;
  issued: string;
};

const inr = (value: number) =>
  `INR ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Number(value) || 0)}`;

const voucherRouter = createDatasetRouter({
  settingsKey: "crmVouchers",
  setup: (router) => {
    /** Streams a print-ready PDF for one voucher. */
    router.get(
      "/pdf/:id",
      requirePermission("view"),
      asyncHandler(async (req, res) => {
        const organizationId = req.auth!.organizationId;
        const [organization, dataset] = await Promise.all([
          prisma.organization.findUnique({ where: { id: organizationId } }),
          readDataset(organizationId, "crmVouchers"),
        ]);
        const vouchers = Array.isArray(dataset["vouchers"]) ? (dataset["vouchers"] as Voucher[]) : [];
        const voucher = vouchers.find((row) => String(row.id) === req.params.id);
        if (!voucher) throw new NotFoundError("Voucher");
        const bank = (dataset["bank"] ?? {}) as Record<string, string>;

        const doc = new PDFDocument({ size: "A4", margin: 50 });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${voucher.no.replace(/[^a-zA-Z0-9_-]/g, "")}.pdf"`,
        );
        doc.pipe(res);

        doc.fontSize(18).font("Helvetica-Bold").fillColor("#17191a").text(organization?.name ?? "Traveldesk");
        doc.fontSize(8).fillColor("#555555");
        if (organization?.address) doc.text(organization.address);
        const contact = [organization?.supportEmail, organization?.phone].filter(Boolean).join("  |  ");
        if (contact) doc.text(contact);

        doc.moveDown(2);
        doc.fontSize(16).font("Helvetica-Bold").fillColor("#2f5c50").text((voucher.type ?? "Voucher").toUpperCase(), { align: "center" });
        doc.fontSize(9).font("Helvetica").fillColor("#555555");
        doc.text(`Voucher No: ${voucher.no}`, { align: "center" });
        doc.text(`Issued: ${voucher.issued}`, { align: "center" });
        doc.moveDown(1.5);

        doc.roundedRect(50, doc.y, 495, 108, 6).fillAndStroke("#f8f9fa", "#e5e7eb");
        const top = doc.y + 12;
        doc.fillColor("#17191a").font("Helvetica-Bold").fontSize(10).text("Booking Details", 64, top);
        doc.font("Helvetica").fontSize(9).fillColor("#374151");
        doc.text(`Property / Service: ${voucher.property}`, 64, top + 18);
        doc.text(`Travel / Stay Dates: ${voucher.dates}`, 64, top + 32);
        doc.text(`Guest: ${voucher.customer}`, 64, top + 46);
        doc.text(`Contact: ${voucher.contact}`, 64, top + 60);
        doc.text(`Linked Lead: ${voucher.lead || "-"}`, 64, top + 74);
        doc.text(`Status: ${voucher.status}`, 64, top + 88);

        doc.y = top + 126;
        doc.font("Helvetica-Bold").fontSize(10).fillColor("#17191a").text("Payment Summary");
        doc.moveDown(0.5);
        doc.font("Helvetica").fontSize(10).fillColor("#374151");
        doc.text(`Total Amount: ${inr(voucher.amount)}`);
        doc.text(`Balance Due: ${inr(voucher.balance)}`);

        doc.moveDown(1.5);
        doc.font("Helvetica-Bold").fontSize(10).fillColor("#17191a").text("Bank Details");
        doc.font("Helvetica").fontSize(9).fillColor("#374151");
        doc.text(`Bank: ${bank["bankName"] || "Not configured"}`);
        doc.text(`Account: ${bank["accountNumber"] || "Not configured"}`);
        doc.text(`IFSC: ${bank["ifsc"] || "Not configured"}`);
        doc.text(`UPI: ${bank["upi"] || "Not configured"}`);

        doc.moveDown(2);
        doc.fontSize(8).fillColor("#6b7280").text(
          "This voucher is valid for the dates shown. Please carry a government photo ID at check-in. Cancellation as per the agency policy.",
          { align: "left" },
        );

        doc.end();
      }),
    );
  },
});

export default voucherRouter;
