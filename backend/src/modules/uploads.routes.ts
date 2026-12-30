import multer from "multer";
import { Router } from "express";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { NotFoundError, BadRequestError, ForbiddenError } from "../lib/errors";
import { env } from "../config/env";
import { randomToken } from "../lib/utils";
import { recordAudit } from "../services/audit";
import { scanBuffer, ScanOptions } from "../services/virus-scan";
import { hasPermission } from "../domain/rbac";
import { getUploadStorage } from "../services/upload-storage";
import { detectMimeTypeFromBuffer } from "../lib/mime-detect";

const router = Router();
router.use(requireAuth);

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "audio/mpeg",
  "audio/ogg",
  "audio/opus",
  "audio/mp4",
  "audio/aac",
  "audio/wav",
  "video/mp4",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "text/csv",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
    cb(new BadRequestError(`File type ${file.mimetype} is not allowed`));
  },
});

const dto = (a: {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  moduleId: string | null;
  recordId: string | null;
  scanStatus?: string;
  scannedAt?: Date | null;
  createdAt: Date;
}) => ({
  id: a.id,
  filename: a.filename,
  mimeType: a.mimeType,
  size: a.size,
  moduleId: a.moduleId,
  recordId: a.recordId,
  scanStatus: a.scanStatus ?? "",
  scannedAt: a.scannedAt?.toISOString() ?? null,
  url: a.id,
  createdAt: a.createdAt.toISOString(),
});

function assertModuleAccess(
  auth: import("../types/express").AuthContext,
  moduleId: string | null,
  action: "view" | "create" | "delete",
): void {
  if (!moduleId) return;
  if (!hasPermission(auth.permissions, moduleId, action)) {
    throw new ForbiddenError(`Your role cannot ${action} documents in "${moduleId}"`);
  }
}

/**
 * Stable authenticated download URL for an attachment. It points at the API
 * route by attachment id (not at a raw object key); the route resolves the
 * row, checks tenant/module permissions and streams from the configured
 * storage backend, so it works identically for local disk and private S3.
 */
function attachmentUrl(attachmentId: string): string {
  const base = (env.APP_URL || "").replace(/\/+$/, "");
  return `${base}/api/v1/uploads/${encodeURIComponent(attachmentId)}`;
}

function buildStoredName(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, "");
  const BLOCKED_EXTS = new Set([".html", ".htm", ".php", ".php3", ".php4", ".phtml", ".js", ".jsx", ".ts", ".tsx", ".sh", ".bash", ".cmd", ".bat", ".exe", ".dll", ".so"]);
  const safeExt = BLOCKED_EXTS.has(ext) ? ".bin" : ext;
  return `${Date.now()}-${randomToken(6)}${safeExt}`;
}

import path from "node:path";

/** Uploads a document (passport scans, vouchers, invoices…) against a record. */
router.post(
  "/",
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new BadRequestError("No file uploaded (use multipart field 'file')");

    const organizationId = req.auth!.organizationId;
    const moduleId = (req.body.moduleId as string) || null;
    const recordId = (req.body.recordId as string) || null;
    assertModuleAccess(req.auth!, moduleId, "create");

    // Verify the actual file content matches the claimed type using magic bytes
    const verifiedMime = detectMimeTypeFromBuffer(req.file.buffer, req.file.mimetype);
    if (!verifiedMime) {
      throw new BadRequestError(
        "The uploaded file does not match any allowed type. Its content could not be verified.",
      );
    }

    // Malware scan before the file becomes part of the workspace
    const scanOptions: ScanOptions = {};
    const scan = await scanBuffer(req.file.buffer, scanOptions);
    if (!scan.clean) {
      throw new BadRequestError(
        `The uploaded file was rejected by the malware scanner${scan.signature ? ` (${scan.signature})` : ""}.`,
      );
    }

    // A record id from another tenant must never become a place to hang a file.
    if (recordId) {
      const record = await prisma.record.findFirst({
        where: { id: recordId, organizationId },
        select: { id: true },
      });
      if (!record) {
        throw new NotFoundError("Record");
      }
    }

    const storedName = buildStoredName(req.file.originalname);
    const storage = getUploadStorage();
    await storage.save(storedName, req.file.buffer, verifiedMime);

    const attachment = await prisma.attachment.create({
      data: {
        organizationId,
        moduleId,
        recordId,
        filename: req.file.originalname,
        storedName,
        mimeType: verifiedMime,
        size: req.file.size,
        scanStatus: `${scan.scanner}:clean`,
        scannedAt: new Date(),
        uploadedById: req.auth!.apiKeyId ? null : req.auth!.userId,
      },
    });

    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Created",
      moduleId: attachment.moduleId ?? "inbox",
      recordId: attachment.recordId ?? attachment.id,
      label: `File uploaded: ${attachment.filename}`,
      req,
    });

    const responseDto = dto(attachment);
    (responseDto as Record<string, unknown>).url = attachmentUrl(attachment.id);
    return created(res, responseDto);
  }),
);

/** Lists attachments, optionally scoped to a module or record. */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { moduleId, recordId } = req.query as Record<string, string | undefined>;
    if (moduleId) assertModuleAccess(req.auth!, moduleId, "view");
    const permittedModules = req.auth!.permissions.modules;
    const attachments = await prisma.attachment.findMany({
      where: {
        organizationId: req.auth!.organizationId,
        ...(moduleId ? { moduleId } : {}),
        ...(recordId ? { recordId } : {}),
        ...(moduleId || permittedModules === "*"
          ? {}
          : { OR: [{ moduleId: null }, { moduleId: { in: permittedModules } }] }),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return ok(res, attachments.map((a) => {
      const d = dto(a);
      d.url = attachmentUrl(a.id);
      return d;
    }));
  }),
);

/** Streams an attachment back to the client. */
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const attachment = await prisma.attachment.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!attachment) throw new NotFoundError("Attachment");
    assertModuleAccess(req.auth!, attachment.moduleId, "view");

    const storage = getUploadStorage();
    const { body, contentType } = await storage.get(attachment.storedName);

    res.setHeader("Content-Type", contentType);
    const inline = /^(image\/(png|jpeg|webp|gif)|application\/pdf)$/i.test(contentType);
    res.setHeader(
      "Content-Disposition",
      `${inline ? "inline" : "attachment"}; filename="${encodeURIComponent(attachment.filename)}"`,
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    return res.send(body);
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const attachment = await prisma.attachment.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!attachment) throw new NotFoundError("Attachment");
    assertModuleAccess(req.auth!, attachment.moduleId, "delete");

    const storage = getUploadStorage();
    await storage.delete(attachment.storedName);
    await prisma.attachment.delete({ where: { id: attachment.id } });

    return ok(res, { deleted: true });
  }),
);

export default router;