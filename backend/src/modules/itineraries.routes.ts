import { Router } from "express";
import PDFDocument from "pdfkit";
import { usePdfFonts } from "../services/pdf-fonts";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { NotFoundError } from "../lib/errors";
import { parseJson } from "../lib/utils";
import { requireAuth } from "../middlewares/auth";
import { env } from "../config/env";
import { requirePermission } from "../middlewares/rbac";
import { drawBrandMark, lighten, loadOrgBranding, readableOn } from "../services/branding";
import { signItineraryShare } from "../lib/itinerary-share";
import { drawCoverImage, loadPdfImage } from "../services/pdf-image";

type ItineraryDay = {
  id?: number;
  title?: string;
  desc?: string;
  hotel?: string;
  meals?: string;
  transport?: string;
  activities?: string;
  supplier?: string;
  rooming?: string;
  dayCost?: number;
  inclusions?: string[];
  exclusions?: string[];
  /** Public JPG/PNG link or data URL shown beside this day in the PDF. */
  image?: string;
};

type Itinerary = {
  id: number;
  ref: string;
  subject: string;
  client: string;
  dest: string;
  duration: string;
  nights: number;
  pax: number;
  startDate: string;
  endDate: string;
  price: number;
  template: string;
  locations: string;
  status: string;
  days: ItineraryDay[];
  inclusions: string[];
  exclusions: string[];
};

const router = Router();
router.use(requireAuth);

/**
 * Itinerary documents.
 *
 * Itineraries are real workspace records (`moduleId: "itineraries"`), so this
 * module only owns the PDF render. The old `crmItineraries` JSON fallback was
 * removed; legacy rows are imported into `Record` by
 * `npm run migrate:legacy-datasets`.
 */
router.get(
  "/pdf/:id",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const { streamItineraryPdf } = await import("../services/itinerary-pdf");
    await streamItineraryPdf(res, organizationId, req.params.id);
  }),
);

router.post(
  "/:id/share-link",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const record = await prisma.record.findFirst({
      where: {
        organizationId: req.auth!.organizationId,
        id: req.params.id,
        moduleId: "itineraries",
        deletedAt: null,
      },
      select: { id: true },
    });
    if (!record) throw new NotFoundError("Itinerary record");
    const token = signItineraryShare(req.auth!.organizationId, record.id);
    const base = (env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
    return ok(res, {
      token,
      url: `${base}/itinerary/${token}`,
      expiresInDays: 30,
    });
  }),
);

export default router;
