import PDFDocument from "pdfkit";
import { usePdfFonts } from "./pdf-fonts";
import { isHexColor, lighten, loadOrgBranding, normaliseHex, readableOn, type OrgBranding } from "./branding";

/**
 * Promotional flyer generator.
 *
 * An agency promotes a trip far more often than it quotes one — a beach offer
 * on Instagram, a "book by Friday" deal on WhatsApp, a price-led poster at the
 * counter. This turns a handful of fields into a real, branded A4 poster that
 * carries the agency's own logo and accent colour, so a flyer never goes out
 * in someone else's colours.
 *
 * Six layouts share one set of fields, so a person fills the form once and
 * switches the design until it looks right. Everything is vector text drawn by
 * pdfkit — no external assets, no images to source — which keeps the output
 * crisp at any size and cheap to generate.
 */

export type FlyerTemplateMeta = {
  key: string;
  label: string;
  description: string;
};

export const FLYER_TEMPLATES: FlyerTemplateMeta[] = [
  {
    key: "spotlight",
    label: "Spotlight",
    description: "A full-colour hero with the price in a badge — built for a headline destination offer.",
  },
  {
    key: "split",
    label: "Split panel",
    description: "A solid colour panel down the left, highlights on the right. Clean and modern.",
  },
  {
    key: "ribbon",
    label: "Ribbon",
    description: "A top ribbon with the offer centred beneath — reads well on WhatsApp.",
  },
  {
    key: "ticket",
    label: "Offer ticket",
    description: "A coupon-style layout with a detachable price stub.",
  },
  {
    key: "magazine",
    label: "Editorial",
    description: "A magazine-cover treatment with a large hero block and two-column highlights.",
  },
  {
    key: "minimal",
    label: "Minimal",
    description: "A whitespace-led layout that lets the headline and price do the talking.",
  },
];

const DEFAULT_ACCENT = "#1f4d44";
const DARK = "#17191a";
const MUTED = "#5b5f66";
const PAGE = { w: 595.28, h: 841.89, m: 44 };

export function isFlyerTemplate(key: string): boolean {
  return FLYER_TEMPLATES.some((item) => item.key === key);
}

export type FlyerInput = {
  organizationId: string;
  template?: string;
  headline: string;
  subheadline?: string;
  destination?: string;
  nights?: number;
  price?: number;
  priceNote?: string;
  highlights?: string[];
  validTill?: string;
  offerNote?: string;
  ctaText?: string;
  phone?: string;
  whatsapp?: string;
  website?: string;
  accent?: string;
  currency?: string;
};

type Resolved = {
  headline: string;
  subheadline: string;
  destination: string;
  nights: number | null;
  price: number | null;
  priceLabel: string;
  priceNote: string;
  highlights: string[];
  validTill: string;
  offerNote: string;
  ctaText: string;
  phone: string;
  whatsapp: string;
  website: string;
};

type Ctx = {
  branding: OrgBranding;
  accent: string;
  soft: string;
  onAccent: string;
  fields: Resolved;
};

/** `₹18,500`, `$1,299` — no decimals on a poster. Never throws on a bad code. */
function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency || ""} ${Math.round(amount).toLocaleString("en-IN")}`.trim();
  }
}

/** A city/date-ish string for the filename. */
function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "promo"
  );
}

function drawMarkOnCard(
  doc: PDFKit.PDFDocument,
  branding: OrgBranding,
  x: number,
  y: number,
  size: number,
  accent: string,
): void {
  doc.roundedRect(x - 5, y - 5, size + 10, size + 10, 9).fill("#ffffff");
  // On a coloured band the mark must not blend in: a white tile with coloured
  // initials reads on any background.
  if (branding.logo) {
    try {
      doc.image(branding.logo, x, y, { fit: [size, size] });
      return;
    } catch {
      /* fall through to initials */
    }
  }
  doc.rect(x, y, size, size).fill(accent);
  doc
    .fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(Math.round(size * 0.42))
    .text(branding.initials, x, y + size * 0.3, { width: size, align: "center" });
}

/** One bullet row; returns the y to continue from. */
function bullet(
  doc: PDFKit.PDFDocument,
  text: string,
  x: number,
  y: number,
  width: number,
  color: string,
  dotColor: string,
): number {
  doc.circle(x + 3, y + 5, 2).fill(dotColor);
  doc.fillColor(color).font("Helvetica").fontSize(10.5).text(text, x + 12, y, { width: width - 12 });
  return doc.y + 5;
}

/** The contact strip shared by every layout. `light` prints for a dark band. */
function contactLine(ctx: Ctx, separator = "   ·   "): string {
  const parts: string[] = [];
  if (ctx.fields.phone) parts.push(ctx.fields.phone);
  if (ctx.fields.whatsapp && ctx.fields.whatsapp !== ctx.fields.phone) {
    parts.push(`WhatsApp ${ctx.fields.whatsapp}`);
  }
  if (ctx.fields.website) parts.push(ctx.fields.website);
  return parts.join(separator);
}

/* ------------------------------------------------------------------ *
 * Layouts
 * ------------------------------------------------------------------ */

function layoutSpotlight(doc: PDFKit.PDFDocument, ctx: Ctx): void {
  const { accent, soft, onAccent, fields, branding } = ctx;
  const heroH = 372;

  doc.rect(0, 0, PAGE.w, heroH).fill(accent);
  // Soft decorative arcs so the band looks designed, not empty.
  doc.save();
  doc.fillOpacity(0.1);
  doc.circle(PAGE.w - 60, 70, 170).fill("#ffffff");
  doc.circle(90, heroH - 30, 110).fill("#ffffff");
  doc.restore();
  doc.fillOpacity(1);

  drawMarkOnCard(doc, branding, PAGE.m, PAGE.m, 44, accent);
  doc
    .fillColor(onAccent)
    .font("Helvetica-Bold")
    .fontSize(13)
    .text(branding.name, PAGE.m + 58, PAGE.m + 6, { width: PAGE.w - PAGE.m * 2 - 58 });
  if (fields.destination) {
    doc
      .fillColor(onAccent)
      .font("Helvetica")
      .fontSize(9.5)
      .text(fields.destination.toUpperCase(), PAGE.m + 58, PAGE.m + 24, {
        width: PAGE.w - PAGE.m * 2 - 58,
        characterSpacing: 1.5,
      });
  }

  let y = 150;
  doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(40).text(fields.headline, PAGE.m, y, {
    width: PAGE.w - PAGE.m * 2,
    lineGap: 2,
  });
  y = doc.y + 10;
  if (fields.subheadline) {
    doc.fillColor(onAccent).font("Helvetica").fontSize(15).text(fields.subheadline, PAGE.m, y, {
      width: PAGE.w - PAGE.m * 2 - 150,
      lineGap: 2,
    });
  }

  if (fields.price !== null) {
    const bx = PAGE.w - PAGE.m - 168;
    const by = heroH - 96;
    doc.roundedRect(bx, by, 168, 72, 14).fill("#ffffff");
    doc.fillColor(accent).font("Helvetica-Bold").fontSize(11).text("FROM", bx + 16, by + 12, {
      characterSpacing: 1.2,
    });
    doc.fillColor(DARK).font("Helvetica-Bold").fontSize(26).text(fields.priceLabel, bx + 16, by + 26, {
      width: 140,
    });
  }

  y = heroH + 32;
  if (fields.priceNote) {
    doc.fillColor(MUTED).font("Helvetica-Oblique").fontSize(10).text(fields.priceNote, PAGE.m, y);
    y = doc.y + 8;
  }
  doc.fillColor(DARK).font("Helvetica-Bold").fontSize(12).text("TRIP HIGHLIGHTS", PAGE.m, y, {
    characterSpacing: 0.6,
  });
  y = doc.y + 8;
  doc
    .moveTo(PAGE.m, y)
    .lineTo(PAGE.w - PAGE.m, y)
    .strokeColor(soft)
    .lineWidth(1.5)
    .stroke();
  y += 12;

  const colWidth = (PAGE.w - PAGE.m * 2 - 24) / 2;
  const half = Math.ceil(fields.highlights.length / 2);
  const left = fields.highlights.slice(0, half);
  const right = fields.highlights.slice(half);
  let leftY = y;
  let rightY = y;
  for (const item of left) leftY = bullet(doc, item, PAGE.m, leftY, colWidth, DARK, accent);
  for (const item of right) rightY = bullet(doc, item, PAGE.m + colWidth + 24, rightY, colWidth, DARK, accent);

  drawBottomBand(doc, ctx, Math.max(leftY, rightY));
}

function layoutSplit(doc: PDFKit.PDFDocument, ctx: Ctx): void {
  const { accent, onAccent, fields, branding } = ctx;
  const panelW = 220;

  doc.rect(0, 0, panelW, PAGE.h).fill(accent);
  doc.save();
  doc.fillOpacity(0.1);
  doc.circle(60, PAGE.h - 90, 150).fill("#ffffff");
  doc.restore();
  doc.fillOpacity(1);

  drawMarkOnCard(doc, branding, 30, 34, 44, accent);
  doc
    .fillColor(onAccent)
    .font("Helvetica-Bold")
    .fontSize(12)
    .text(branding.name, 30, 92, { width: panelW - 60 });

  doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(30).text(fields.headline, 30, 170, {
    width: panelW - 60,
    lineGap: 2,
  });
  if (fields.subheadline) {
    doc.fillColor(onAccent).font("Helvetica").fontSize(12).text(fields.subheadline, 30, doc.y + 8, {
      width: panelW - 60,
      lineGap: 1,
    });
  }

  if (fields.price !== null) {
    doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(10).text("FROM", 30, PAGE.h - 150, {
      characterSpacing: 1.2,
    });
    doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(26).text(fields.priceLabel, 30, PAGE.h - 138, {
      width: panelW - 60,
    });
  }

  const rx = panelW + 34;
  const rw = PAGE.w - rx - PAGE.m;
  let y = PAGE.m + 6;
  if (fields.destination) {
    doc.fillColor(accent).font("Helvetica-Bold").fontSize(11).text(fields.destination.toUpperCase(), rx, y, {
      characterSpacing: 1.4,
    });
    y = doc.y + 14;
  }
  doc.fillColor(DARK).font("Helvetica-Bold").fontSize(13).text("WHY THIS TRIP", rx, y);
  y = doc.y + 12;
  for (const item of fields.highlights) {
    y = bullet(doc, item, rx, y, rw, DARK, accent);
  }

  if (fields.validTill || fields.offerNote) {
    y += 8;
    doc.roundedRect(rx, y, rw, fields.validTill && fields.offerNote ? 66 : 46, 12).fill(ctx.soft);
    let iy = y + 12;
    if (fields.offerNote) {
      doc.fillColor(DARK).font("Helvetica-Bold").fontSize(11).text(fields.offerNote, rx + 14, iy, {
        width: rw - 28,
      });
      iy = doc.y + 4;
    }
    if (fields.validTill) {
      doc.fillColor(accent).font("Helvetica-Bold").fontSize(10).text(`Valid till ${fields.validTill}`, rx + 14, iy, {
        width: rw - 28,
      });
    }
  }

  drawBottomBand(doc, ctx, PAGE.h - 120, panelW);
}

function layoutRibbon(doc: PDFKit.PDFDocument, ctx: Ctx): void {
  const { accent, soft, onAccent, fields, branding } = ctx;

  doc.rect(0, 0, PAGE.w, 88).fill(accent);
  drawMarkOnCard(doc, branding, PAGE.m, 22, 44, accent);
  doc
    .fillColor(onAccent)
    .font("Helvetica-Bold")
    .fontSize(15)
    .text(branding.name, PAGE.m + 60, 28, { width: PAGE.w - PAGE.m * 2 - 60 });
  if (fields.destination) {
    doc.fillColor(onAccent).font("Helvetica").fontSize(10).text(fields.destination, PAGE.m + 60, 50, {
      width: PAGE.w - PAGE.m * 2 - 60,
    });
  }

  let y = 150;
  doc.fillColor(DARK).font("Helvetica-Bold").fontSize(38).text(fields.headline, PAGE.m, y, {
    width: PAGE.w - PAGE.m * 2,
    align: "center",
    lineGap: 2,
  });
  y = doc.y + 10;
  if (fields.subheadline) {
    doc.fillColor(MUTED).font("Helvetica").fontSize(14).text(fields.subheadline, PAGE.m, y, {
      width: PAGE.w - PAGE.m * 2,
      align: "center",
    });
    y = doc.y + 6;
  }
  doc.moveTo(PAGE.w / 2 - 40, y + 6).lineTo(PAGE.w / 2 + 40, y + 6).strokeColor(accent).lineWidth(3).stroke();
  y += 30;

  if (fields.price !== null || fields.priceNote) {
    const boxH = fields.priceNote ? 84 : 66;
    doc.roundedRect(PAGE.m, y, PAGE.w - PAGE.m * 2, boxH, 16).fill(soft);
    if (fields.price !== null) {
      doc.fillColor(accent).font("Helvetica-Bold").fontSize(30).text(fields.priceLabel, PAGE.m, y + 14, {
        width: PAGE.w - PAGE.m * 2,
        align: "center",
      });
      if (fields.priceNote) {
        doc.fillColor(MUTED).font("Helvetica").fontSize(10.5).text(fields.priceNote, PAGE.m, doc.y + 2, {
          width: PAGE.w - PAGE.m * 2,
          align: "center",
        });
      }
    }
    y += boxH + 26;
  }

  // Two-column feature cards.
  const colWidth = (PAGE.w - PAGE.m * 2 - 18) / 2;
  const half = Math.ceil(fields.highlights.length / 2);
  const columns = [fields.highlights.slice(0, half), fields.highlights.slice(half)];
  columns.forEach((column, index) => {
    let cy = y;
    const cx = PAGE.m + index * (colWidth + 18);
    for (const item of column) {
      const h = Math.max(38, doc.heightOfString(item, { width: colWidth - 30 }) + 20);
      doc.roundedRect(cx, cy, colWidth, h, 10).fill("#ffffff").strokeColor(soft).lineWidth(1).stroke();
      doc.circle(cx + 16, cy + 15, 3).fill(accent);
      doc.fillColor(DARK).font("Helvetica").fontSize(10.5).text(item, cx + 27, cy + 9, {
        width: colWidth - 36,
      });
      cy += h + 10;
    }
  });

  drawBottomBand(doc, ctx, PAGE.h - 110);
}

function layoutTicket(doc: PDFKit.PDFDocument, ctx: Ctx): void {
  const { accent, soft, onAccent, fields, branding } = ctx;

  // Header band.
  doc.rect(0, 0, PAGE.w, 96).fill(accent);
  drawMarkOnCard(doc, branding, PAGE.m, 26, 44, accent);
  doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(15).text(branding.name, PAGE.m + 60, 32, {
    width: PAGE.w - PAGE.m * 2 - 60,
  });
  doc.fillColor(onAccent).font("Helvetica").fontSize(10).text("BOOKING OPEN NOW", PAGE.m + 60, 54, {
    characterSpacing: 1.4,
  });

  const cardX = PAGE.m;
  const cardY = 150;
  const cardW = PAGE.w - PAGE.m * 2;
  const cardH = 470;

  doc.roundedRect(cardX, cardY, cardW, cardH, 18).fill("#ffffff").strokeColor(soft).lineWidth(2).stroke();

  // Detachable stub.
  const stubW = 150;
  doc.save();
  doc.roundedRect(cardX, cardY, stubW, cardH, 18).fill(accent);
  doc.rect(cardX, cardY, stubW, cardH).fill(accent);
  doc.restore();
  doc
    .moveTo(cardX + stubW, cardY + 14)
    .lineTo(cardX + stubW, cardY + cardH - 14)
    .dash(4, { space: 5 })
    .strokeColor(soft)
    .lineWidth(1.5)
    .stroke()
    .undash();

  doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(16).text("SPECIAL", cardX + 16, cardY + 30, {
    width: stubW - 32,
  });
  doc.fillColor(onAccent).font("Helvetica").fontSize(10).text("OFFER", cardX + 16, cardY + 50, {
    width: stubW - 32,
    characterSpacing: 2,
  });
  if (fields.price !== null) {
    doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(26).text(fields.priceLabel, cardX + 16, cardY + cardH - 130, {
      width: stubW - 32,
    });
    doc.fillColor(onAccent).font("Helvetica").fontSize(9).text(fields.priceNote || "per person", cardX + 16, doc.y + 2, {
      width: stubW - 32,
    });
  }

  const bx = cardX + stubW + 26;
  const bw = cardW - stubW - 52;
  let y = cardY + 30;
  if (fields.destination) {
    doc.fillColor(accent).font("Helvetica-Bold").fontSize(10).text(fields.destination.toUpperCase(), bx, y, {
      characterSpacing: 1.4,
    });
    y = doc.y + 8;
  }
  doc.fillColor(DARK).font("Helvetica-Bold").fontSize(28).text(fields.headline, bx, y, { width: bw, lineGap: 1 });
  y = doc.y + 8;
  if (fields.subheadline) {
    doc.fillColor(MUTED).font("Helvetica").fontSize(11.5).text(fields.subheadline, bx, y, { width: bw });
    y = doc.y + 14;
  }
  doc.moveTo(bx, y).lineTo(bx + bw, y).strokeColor(soft).lineWidth(1).stroke();
  y += 12;
  for (const item of fields.highlights) {
    y = bullet(doc, item, bx, y, bw, DARK, accent);
  }
  if (fields.offerNote) {
    doc.fillColor(accent).font("Helvetica-Bold").fontSize(11).text(fields.offerNote, bx, y + 8, { width: bw });
  }

  drawBottomBand(doc, ctx, cardY + cardH + 26);
}

function layoutMagazine(doc: PDFKit.PDFDocument, ctx: Ctx): void {
  const { accent, onAccent, fields, branding } = ctx;

  const heroY = 0;
  const heroH = 430;
  doc.rect(0, heroY, PAGE.w, heroH).fill(accent);
  doc.save();
  doc.fillOpacity(0.14);
  doc.circle(PAGE.w - 40, 120, 200).fill("#ffffff");
  doc.circle(70, 360, 130).fill("#ffffff");
  doc.restore();
  doc.fillOpacity(1);

  drawMarkOnCard(doc, branding, PAGE.m, PAGE.m, 40, accent);
  doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(12).text(branding.name, PAGE.m + 54, PAGE.m + 4, {
    width: PAGE.w - PAGE.m * 2 - 54,
  });
  doc
    .fillColor(onAccent)
    .font("Helvetica")
    .fontSize(9)
    .text(fields.destination ? fields.destination.toUpperCase() : "TRAVEL OFFER", PAGE.m + 54, PAGE.m + 22, {
      width: PAGE.w - PAGE.m * 2 - 54,
      characterSpacing: 1.6,
    });

  doc.fillColor(onAccent).font("Helvetica-Bold").fontSize(44).text(fields.headline, PAGE.m, heroH - 210, {
    width: PAGE.w - PAGE.m * 2,
    lineGap: 2,
  });
  if (fields.subheadline) {
    doc.fillColor(onAccent).font("Helvetica").fontSize(14).text(fields.subheadline, PAGE.m, doc.y + 8, {
      width: PAGE.w - PAGE.m * 2 - 120,
    });
  }

  let y = heroH + 30;
  if (fields.price !== null) {
    doc.fillColor(MUTED).font("Helvetica-Bold").fontSize(10).text("STARTING FROM", PAGE.m, y, { characterSpacing: 1.2 });
    doc.fillColor(accent).font("Helvetica-Bold").fontSize(34).text(fields.priceLabel, PAGE.m, y + 14);
    if (fields.priceNote) {
      doc.fillColor(MUTED).font("Helvetica").fontSize(10).text(fields.priceNote, PAGE.m, doc.y + 2);
    }
    y = doc.y + 18;
  }

  doc.moveTo(PAGE.m, y).lineTo(PAGE.w - PAGE.m, y).strokeColor(accent).lineWidth(2).stroke();
  y += 14;
  doc.fillColor(DARK).font("Helvetica-Bold").fontSize(12).text("INSIDE THIS TRIP", PAGE.m, y, { characterSpacing: 0.6 });
  y = doc.y + 10;

  const colWidth = (PAGE.w - PAGE.m * 2 - 26) / 2;
  const half = Math.ceil(fields.highlights.length / 2);
  let leftY = y;
  let rightY = y;
  for (const item of fields.highlights.slice(0, half)) {
    leftY = bullet(doc, item, PAGE.m, leftY, colWidth, DARK, accent);
  }
  for (const item of fields.highlights.slice(half)) {
    rightY = bullet(doc, item, PAGE.m + colWidth + 26, rightY, colWidth, DARK, accent);
  }

  drawBottomBand(doc, ctx, Math.max(leftY, rightY));
}

function layoutMinimal(doc: PDFKit.PDFDocument, ctx: Ctx): void {
  const { accent, soft, fields, branding } = ctx;

  doc.rect(0, 0, PAGE.w, 8).fill(accent);

  drawMarkOnCard(doc, branding, PAGE.m, PAGE.m, 38, accent);
  doc.fillColor(DARK).font("Helvetica-Bold").fontSize(12).text(branding.name, PAGE.m + 52, PAGE.m + 4, {
    width: PAGE.w - PAGE.m * 2 - 52,
  });
  if (fields.destination) {
    doc.fillColor(MUTED).font("Helvetica").fontSize(9.5).text(fields.destination.toUpperCase(), PAGE.m + 52, PAGE.m + 22, {
      width: PAGE.w - PAGE.m * 2 - 52,
      characterSpacing: 1.6,
    });
  }

  let y = 200;
  doc.fillColor(DARK).font("Helvetica-Bold").fontSize(42).text(fields.headline, PAGE.m, y, {
    width: PAGE.w - PAGE.m * 2,
    align: "center",
    lineGap: 2,
  });
  y = doc.y + 12;
  if (fields.subheadline) {
    doc.fillColor(MUTED).font("Helvetica").fontSize(14).text(fields.subheadline, PAGE.m, y, {
      width: PAGE.w - PAGE.m * 2,
      align: "center",
    });
    y = doc.y + 10;
  }
  doc.moveTo(PAGE.w / 2 - 26, y + 8).lineTo(PAGE.w / 2 + 26, y + 8).strokeColor(accent).lineWidth(2).stroke();
  y += 34;

  if (fields.price !== null) {
    doc.fillColor(MUTED).font("Helvetica").fontSize(10).text("FROM", PAGE.m, y, {
      width: PAGE.w - PAGE.m * 2,
      align: "center",
      characterSpacing: 2,
    });
    doc.fillColor(accent).font("Helvetica-Bold").fontSize(40).text(fields.priceLabel, PAGE.m, y + 14, {
      width: PAGE.w - PAGE.m * 2,
      align: "center",
    });
    if (fields.priceNote) {
      doc.fillColor(MUTED).font("Helvetica").fontSize(10.5).text(fields.priceNote, PAGE.m, doc.y + 2, {
        width: PAGE.w - PAGE.m * 2,
        align: "center",
      });
    }
    y = doc.y + 24;
  }

  y += 6;
  for (const item of fields.highlights) {
    doc.fillColor(DARK).font("Helvetica").fontSize(11).text(item, PAGE.m, y, {
      width: PAGE.w - PAGE.m * 2,
      align: "center",
    });
    y = doc.y + 6;
  }

  if (fields.validTill || fields.offerNote) {
    y += 10;
    doc.rect(PAGE.m + 60, y, PAGE.w - (PAGE.m + 60) * 2, 0.8).fill(soft);
    y += 14;
    if (fields.offerNote) {
      doc.fillColor(accent).font("Helvetica-Bold").fontSize(11).text(fields.offerNote, PAGE.m, y, {
        width: PAGE.w - PAGE.m * 2,
        align: "center",
      });
      y = doc.y + 3;
    }
    if (fields.validTill) {
      doc.fillColor(MUTED).font("Helvetica").fontSize(10).text(`Valid till ${fields.validTill}`, PAGE.m, y, {
        width: PAGE.w - PAGE.m * 2,
        align: "center",
      });
    }
  }

  drawBottomBand(doc, ctx, Math.max(y + 20, PAGE.h - 120));
}

/** The closing strip: call-to-action and the agency's contact details. */
function drawBottomBand(
  doc: PDFKit.PDFDocument,
  ctx: Ctx,
  contentBottom: number,
  minX = 0,
): void {
  const bandH = 92;
  const y = Math.min(Math.max(contentBottom + 26, PAGE.h - bandH - 40), PAGE.h - bandH);
  const x = minX || 0;
  const width = PAGE.w - x;

  doc.rect(x, y, width, bandH).fill(ctx.accent);
  const textX = x + (minX ? 34 : PAGE.m);
  const textW = width - (minX ? 68 : PAGE.m * 2);

  doc
    .fillColor(ctx.onAccent)
    .font("Helvetica-Bold")
    .fontSize(15)
    .text(ctx.fields.ctaText || "Book now", textX, y + 20, { width: textW });
  const contact = contactLine(ctx);
  if (contact) {
    doc
      .fillColor(ctx.onAccent)
      .font("Helvetica")
      .fontSize(11)
      .text(contact, textX, y + 46, { width: textW, lineGap: 2 });
  }
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

export async function generateFlyerPdf(
  input: FlyerInput,
): Promise<{ filename: string; stream: PDFKit.PDFDocument }> {
  const branding = await loadOrgBranding(input.organizationId);
  const accent = isHexColor(input.accent)
    ? normaliseHex(input.accent!)
    : branding.brandColor || DEFAULT_ACCENT;

  const highlights = (input.highlights ?? [])
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 10);

  const fields: Resolved = {
    headline: input.headline.trim().slice(0, 90) || "Your next trip",
    subheadline: (input.subheadline ?? "").trim().slice(0, 160),
    destination: (input.destination ?? "").trim().slice(0, 80),
    nights: typeof input.nights === "number" && Number.isFinite(input.nights) ? input.nights : null,
    price: typeof input.price === "number" && Number.isFinite(input.price) && input.price >= 0 ? input.price : null,
    priceLabel:
      typeof input.price === "number" && Number.isFinite(input.price) && input.price >= 0
        ? money(input.price, input.currency ?? "INR")
        : "",
    priceNote: (input.priceNote ?? "").trim().slice(0, 100),
    highlights: highlights.length > 0 ? highlights : ["Handpicked hotels", "Private transfers", "Curated experiences"],
    validTill: (input.validTill ?? "").trim().slice(0, 40),
    offerNote: (input.offerNote ?? "").trim().slice(0, 120),
    ctaText: (input.ctaText ?? "").trim().slice(0, 60),
    phone: (input.phone ?? "").trim().slice(0, 40),
    whatsapp: (input.whatsapp ?? "").trim().slice(0, 40),
    website: (input.website ?? "").trim().slice(0, 80),
  };

  const ctx: Ctx = {
    branding,
    accent,
    soft: lighten(accent, 0.88),
    onAccent: readableOn(accent),
    fields,
  };

  const doc = new PDFDocument({ size: "A4", margin: PAGE.m });
  usePdfFonts(doc);
  const key = input.template && isFlyerTemplate(input.template) ? input.template : FLYER_TEMPLATES[0]!.key;

  if (key === "split") layoutSplit(doc, ctx);
  else if (key === "ribbon") layoutRibbon(doc, ctx);
  else if (key === "ticket") layoutTicket(doc, ctx);
  else if (key === "magazine") layoutMagazine(doc, ctx);
  else if (key === "minimal") layoutMinimal(doc, ctx);
  else layoutSpotlight(doc, ctx);

  // The agency's own signature at the very bottom of every design.
  doc
    .fillColor("#9aa0a6")
    .font("Helvetica")
    .fontSize(7.5)
    .text(
      `${branding.name}${fields.website ? `  ·  ${fields.website}` : ""}`,
      PAGE.m,
      PAGE.h - 26,
      { width: PAGE.w - PAGE.m * 2, align: "center" },
    );

  doc.end();
  return { filename: `flyer-${slugify(fields.headline)}.pdf`, stream: doc };
}
