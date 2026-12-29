import { Router, type Request, type Response, type NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { UnauthorizedError, NotFoundError, BadRequestError } from "../lib/errors";
import { env } from "../config/env";
import { getUploadStorage } from "../services/upload-storage";
import { CUSTOMER_COOKIE } from "./customer-auth.routes";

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
  if (
    !payload ||
    payload.audience !== "customer" ||
    !payload.leadId ||
    !payload.org ||
    !payload.email
  ) {
    throw new UnauthorizedError("Invalid customer token");
  }
  return payload;
}

function readToken(req: Request): string | null {
  const header = req.header("authorization");
  if (header?.toLowerCase().startsWith("bearer ")) return header.slice(7).trim();
  const cookieToken = (req as Request & { cookies?: Record<string, string> }).cookies?.[CUSTOMER_COOKIE];
  return cookieToken || null;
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

/**
 * Every portal query is scoped to the signed-in customer's organisation and
 * *exact* email. The old fallback OR'd in `phone contains last-6-digits`,
 * which let a customer see other people's bookings whenever their phone
 * number happened to share a digit suffix (including digits in notes).
 */
function customerScope(c: CustomerClaims) {
  return {
    organizationId: c.org,
    email: { equals: c.email, mode: "insensitive" as const },
    deletedAt: null,
  };
}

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

// Returns the customer's records linked by exact email across the modules they care about.
router.get(
  "/records",
  asyncHandler(async (req, res) => {
    const c = (req as Request & { customer: CustomerClaims }).customer;
    const modules = ["bookings", "quotations", "leads", "finance", "itineraries"];
    const rows = await prisma.record.findMany({
      where: {
        ...customerScope(c),
        moduleId: { in: modules },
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
      where: customerScope(c),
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
      where: customerScope(c),
      select: { id: true },
    });
    const recordIds = new Set(records.map((r) => r.id));
    const attachment = await prisma.attachment.findFirst({
      where: { id: req.params.attachmentId, organizationId: c.org },
    });
    if (!attachment || !attachment.recordId || !recordIds.has(attachment.recordId)) {
      throw new NotFoundError("Document");
    }
    let file: { body: Buffer; contentType: string };
    try {
      file = await getUploadStorage().get(attachment.storedName);
    } catch {
      throw new NotFoundError("File");
    }
    res.setHeader("Content-Type", attachment.mimeType || file.contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(attachment.filename)}"`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Length", file.body.length);
    return res.send(file.body);
  }),
);

// Downloads an invoice PDF (customer-authenticated, scoped to their records).
router.get(
  "/invoices/:reference/pdf",
  asyncHandler(async (req, res) => {
    const c = (req as Request & { customer: CustomerClaims }).customer;
    const records = await prisma.record.findMany({
      where: { ...customerScope(c), moduleId: "finance" },
      select: { id: true, reference: true },
    });
    const allowed = new Set(records.map((r) => r.reference));
    if (!allowed.has(req.params.reference)) {
      throw new NotFoundError("Invoice");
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
      where: { ...customerScope(c), moduleId: "finance" },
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
    if (!body) throw new BadRequestError("Message cannot be empty");
    if (body.length > 4000) throw new BadRequestError("Message is too long");
    const record = await prisma.record.create({
      data: {
        organizationId: c.org,
        moduleId: "support",
        reference: `MSG-${Date.now()}`,
        name: c.name || c.email,
        email: c.email,
        phone: "",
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
