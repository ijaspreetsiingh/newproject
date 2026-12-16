import { Router, type Request, type Response, type NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { UnauthorizedError, NotFoundError } from "../lib/errors";
import { env } from "../config/env";

const router = Router();

type CustomerClaims = {
  sub: string;
  leadId: string;
  org: string;
  email: string;
  phone?: string;
  name: string;
  audience: "customer";
};

function verifyCustomerToken(token: string): CustomerClaims {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { audience: "customer" }) as CustomerClaims;
  if (!payload || payload.audience !== "customer" || !payload.leadId) {
    throw new UnauthorizedError("Invalid customer token");
  }
  return payload;
}

function readToken(req: Request): string | null {
  const header = req.header("authorization");
  if (header?.toLowerCase().startsWith("bearer ")) return header.slice(7).trim();
  return null;
}

export function requireCustomerAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = readToken(req);
    if (!token) throw new UnauthorizedError();
    const claims = verifyCustomerToken(token);
    (req as Request & { customer?: CustomerClaims }).customer = claims;
    next();
  } catch (err) {
    next(err);
  }
}

router.use(requireCustomerAuth);

router.get(
  "/me",
  asyncHandler(async (req, res) => {
    const c = (req as Request & { customer: CustomerClaims }).customer;
    const [lead, organization] = await Promise.all([
      prisma.record.findFirst({ where: { id: c.leadId, organizationId: c.org, deletedAt: null } }),
      prisma.organization.findUnique({
        where: { id: c.org },
        select: { name: true, supportEmail: true, phone: true, logoUrl: true, brandColor: true },
      }),
    ]);
    if (!lead) throw new NotFoundError("Customer");
    return ok(res, {
      id: lead.id,
      name: lead.name || lead.email,
      email: lead.email,
      phone: lead.phone,
      ownerName: lead.ownerName,
      organizationId: lead.organizationId,
      organizationName: organization?.name ?? "Your travel agency",
      // Agency branding so the self-service portal carries their logo and colour.
      organizationLogo: organization?.logoUrl ?? "",
      organizationBrandColor: organization?.brandColor ?? "",
      supportEmail: organization?.supportEmail ?? "",
      supportPhone: organization?.phone ?? "",
    });
  }),
);

// Returns the customer's records linked by email across the modules they care about.
router.get(
  "/records",
  asyncHandler(async (req, res) => {
    const c = (req as Request & { customer: CustomerClaims }).customer;
    const modules = ["bookings", "quotations", "leads", "finance", "itineraries"];
    const rows = await prisma.record.findMany({
      where: {
        organizationId: c.org,
        moduleId: { in: modules },
        deletedAt: null,
        OR: [
          { email: { equals: c.email, mode: "insensitive" } },
          ...(c.phone ? [{ phone: { contains: c.phone.replace(/\\D/g, "").slice(-6) } }] : []),
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return ok(res, rows.map((r) => ({
      id: r.id,
      moduleId: r.moduleId,
      reference: r.reference,
      name: r.name,
      status: r.status,
      destination: r.destination,
      date: r.date,
      amount: Number(r.amount),
      currency: r.currency,
      detail: r.detail,
      pax: r.pax,
      ownerName: r.ownerName,
      createdAt: r.createdAt,
    })));
  }),
);

// Returns attachments/documents linked to the customer's records.
router.get(
  "/documents",
  asyncHandler(async (req, res) => {
    const c = (req as Request & { customer: CustomerClaims }).customer;
    const records = await prisma.record.findMany({
      where: {
        organizationId: c.org,
        deletedAt: null,
        OR: [
          { email: { equals: c.email, mode: "insensitive" } },
          ...(c.phone ? [{ phone: { contains: c.phone.replace(/\\D/g, "").slice(-6) } }] : []),
        ],
      },
      select: { id: true },
    });
    const recordIds = records.map((r) => r.id);
    if (recordIds.length === 0) return ok(res, []);
    const attachments = await prisma.attachment.findMany({
      where: { organizationId: c.org, recordId: { in: recordIds } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return ok(res, attachments.map((a) => ({
      id: a.id,
      recordId: a.recordId,
      filename: a.filename,
      mimeType: a.mimeType,
      size: a.size,
      createdAt: a.createdAt,
      downloadUrl: `/api/v1/customer/documents/${a.id}/download`,
    })));
  }),
);

// Downloads a single document (customer-authenticated, scoped to their records).
router.get(
  "/documents/:attachmentId/download",
  asyncHandler(async (req, res) => {
    const c = (req as Request & { customer: CustomerClaims }).customer;
    const records = await prisma.record.findMany({
      where: {
        organizationId: c.org,
        deletedAt: null,
        OR: [
          { email: { equals: c.email, mode: "insensitive" } },
          ...(c.phone ? [{ phone: { contains: c.phone.replace(/\\D/g, "").slice(-6) } }] : []),
        ],
      },
      select: { id: true },
    });
    const recordIds = new Set(records.map((r) => r.id));
    const attachment = await prisma.attachment.findFirst({
      where: { id: req.params.attachmentId, organizationId: c.org },
    });
    if (!attachment || !attachment.recordId || !recordIds.has(attachment.recordId)) {
      throw new (await import("../lib/errors")).NotFoundError("Document");
    }
    const fs = await import("node:fs");
    const pathMod = await import("node:path");
    const envMod = await import("../config/env");
    const uploadDir = pathMod.resolve(process.cwd(), String(envMod.env.UPLOAD_DIR || "uploads"));
    const filePath = pathMod.join(uploadDir, attachment.storedName);
    if (!fs.existsSync(filePath)) throw new (await import("../lib/errors")).NotFoundError("File");
    res.setHeader("Content-Type", attachment.mimeType);
    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(attachment.filename)}"`);
    return fs.createReadStream(filePath).pipe(res);
  }),
);

// Downloads an invoice PDF (customer-authenticated, scoped to their records).
router.get(
  "/invoices/:reference/pdf",
  asyncHandler(async (req, res) => {
    const c = (req as Request & { customer: CustomerClaims }).customer;
    const records = await prisma.record.findMany({
      where: {
        organizationId: c.org,
        moduleId: "finance",
        deletedAt: null,
        OR: [
          { email: { equals: c.email, mode: "insensitive" } },
          ...(c.phone ? [{ phone: { contains: c.phone.replace(/\\D/g, "").slice(-6) } }] : []),
        ],
      },
      select: { id: true, reference: true },
    });
    const allowed = new Set(records.map((r) => r.reference));
    if (!allowed.has(req.params.reference)) {
      throw new (await import("../lib/errors")).NotFoundError("Invoice");
    }
    const { generateInvoicePdf } = await import("../services/invoice-pdf");
    const { filename, stream } = await generateInvoicePdf({ organizationId: c.org, reference: req.params.reference });
    const chunks: Buffer[] = [];
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    await new Promise<void>((resolve, reject) => {
      stream.on("end", resolve);
      stream.on("error", reject);
      stream.end();
    });
    const pdf = Buffer.concat(chunks);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", pdf.length);
    return res.send(pdf);
  }),
);

// Returns payment entries (receipts) for the customer's invoices.
router.get(
  "/payments",
  asyncHandler(async (req, res) => {
    const c = (req as Request & { customer: CustomerClaims }).customer;
    const records = await prisma.record.findMany({
      where: {
        organizationId: c.org,
        moduleId: "finance",
        deletedAt: null,
        OR: [
          { email: { equals: c.email, mode: "insensitive" } },
          ...(c.phone ? [{ phone: { contains: c.phone.replace(/\\D/g, "").slice(-6) } }] : []),
        ],
      },
      select: { id: true, reference: true, amount: true },
    });
    const ledger = await Promise.all(
      records.map(async (r) => {
        const { ledgerTotals } = await import("../services/payment-ledger");
        const t = await ledgerTotals({ organizationId: c.org, moduleId: "finance", reference: r.reference, total: r.amount });
        return {
          invoiceReference: r.reference,
          total: Number(r.amount),
          paid: t.net,
          balance: t.balance,
          status: t.balance <= 0 ? "Paid" : t.net > 0 ? "Partially paid" : "Unpaid",
        };
      }),
    );
    return ok(res, ledger);
  }),
);

// In-portal message thread (customer ↔ agent). Stored as records for CRM visibility.
router.get(
  "/messages",
  asyncHandler(async (req, res) => {
    const c = (req as Request & { customer: CustomerClaims }).customer;
    const rows = await prisma.record.findMany({
      where: { organizationId: c.org, moduleId: "support", email: { equals: c.email, mode: "insensitive" }, deletedAt: null },
      orderBy: { createdAt: "asc" },
      take: 100,
    });
    return ok(res, rows.map((r) => ({
      id: r.id,
      body: r.notes || r.detail || "",
      sender: r.ownerName || "Travel desk",
      createdAt: r.createdAt,
      fromCustomer: r.ownerId === null,
    })));
  }),
);

router.post(
  "/messages",
  asyncHandler(async (req, res) => {
    const c = (req as Request & { customer: CustomerClaims }).customer;
    const body = (req.body as { body?: string })?.body?.trim() || "";
    if (!body) throw new (await import("../lib/errors")).BadRequestError("Message cannot be empty");
    const record = await prisma.record.create({
      data: {
        organizationId: c.org,
        moduleId: "support",
        reference: `MSG-${Date.now()}`,
        name: c.name || c.email,
        email: c.email,
        phone: c.phone || "",
        status: "Open",
        notes: body,
        detail: body,
        ownerName: c.name || "Customer",
      },
    });
    return ok(res, { id: record.id, body, createdAt: record.createdAt });
  }),
);

export default router;
