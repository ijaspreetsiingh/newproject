import crypto from "node:crypto";
import { prisma } from "../lib/prisma";
import { parseJson, stringifyJson } from "../lib/utils";
import { emitToOrg } from "../lib/socket";
import { createNotification } from "./notifications";
import { MODULES } from "../domain/modules";
import {
  invoiceNumberPrefix,
  nextInvoiceNumber,
  nextReference,
} from "./records";
import { sendWhatsApp, sendWhatsAppMedia } from "./whatsapp";
import { getUploadStorage } from "./upload-storage";
import { generateQuotationPdf } from "./quotation-pdf";
import { generateInvoicePdf } from "./invoice-pdf";
import { generateItineraryPdf } from "./itinerary-pdf";
import { generatePackagePdf } from "./package-pdf";
import type { FlowDocumentType } from "./bot-flow-graph";

/**
 * Bot-flow document steps.
 *
 * A customer can ask for a quotation, invoice, itinerary or package during a
 * chat. The runtime first ensures the conversation has a lead, then this
 * service turns the captured answers + lead into a real module record, renders
 * the branded PDF, stores it on the conversation, sends it over WhatsApp and
 * records the outbound message so the inbox shows exactly what was delivered.
 */

export type DocumentAnswer = {
  stepId?: string;
  question?: string;
  answer: string;
  field?: string;
};

export type DocumentLead = {
  id?: string | null;
  name: string;
  email: string;
  phone: string;
  destination: string;
  pax: number | null;
  adults: number | null;
  children: number | null;
  budget: number | null;
  startDate: string;
  endDate: string;
  travelerType: string;
};

export type GenerateDocumentInput = {
  organizationId: string;
  conversationId: string;
  phone: string;
  flowId: string;
  flowName: string;
  stepId: string;
  stepIndex: number;
  documentType: FlowDocumentType;
  caption: string;
  answers: DocumentAnswer[];
  lead: DocumentLead;
};

export type GenerateDocumentResult = {
  recordId: string;
  reference: string;
  filename: string;
  attachmentId: string;
  delivery: string;
  error?: string;
};

const clean = (value: unknown, max = 500) =>
  String(value ?? "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, max);

const todayIso = () => new Date().toISOString().slice(0, 10);

function answerByField(answers: DocumentAnswer[], ...fields: string[]): string {
  const wanted = new Set(fields.map((field) => field.toLowerCase()));
  for (let index = answers.length - 1; index >= 0; index -= 1) {
    const answer = answers[index]!;
    if (answer.field && wanted.has(answer.field.toLowerCase()) && clean(answer.answer)) {
      return clean(answer.answer, 500);
    }
  }
  return "";
}

function answerByQuestion(answers: DocumentAnswer[], pattern: RegExp): string {
  for (let index = answers.length - 1; index >= 0; index -= 1) {
    const answer = answers[index]!;
    if (answer.question && pattern.test(answer.question) && clean(answer.answer)) {
      return clean(answer.answer, 500);
    }
  }
  return "";
}

function parseAmount(value: string): number | null {
  const text = clean(value).replace(/,/g, "");
  if (!text) return null;
  const match = text.match(/(\d+(?:\.\d+)?)\s*(k|lakh|lac|cr|crore)?/i);
  if (!match) return null;
  const base = Number(match[1]);
  if (!Number.isFinite(base)) return null;
  const unit = (match[2] ?? "").toLowerCase();
  if (unit === "k") return Math.round(base * 1_000);
  if (unit === "lakh" || unit === "lac") return Math.round(base * 100_000);
  if (unit === "cr" || unit === "crore") return Math.round(base * 10_000_000);
  return Math.round(base);
}

function normaliseDate(value: string): string {
  const text = clean(value, 40);
  if (!text) return "";
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return "";
}

function daysBetween(startDate: string, endDate: string): number | null {
  const start = normaliseDate(startDate);
  const end = normaliseDate(endDate);
  if (!start || !end) return null;
  const startMs = Date.parse(`${start}T00:00:00Z`);
  const endMs = Date.parse(`${end}T00:00:00Z`);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) return null;
  return Math.round((endMs - startMs) / 86_400_000) + 1;
}

function buildItineraryDays(destination: string, dayCount: number, travelerType: string) {
  const place = destination || "your destination";
  const days = Math.max(1, Math.min(14, dayCount));
  return Array.from({ length: days }, (_, index) => {
    if (days === 1) {
      return {
        day: 1,
        title: `${place} day trip`,
        description: `Explore ${place} at a relaxed pace with sightseeing and local experiences.`,
        meals: "Breakfast",
        transport: "Private transfer",
      };
    }
    if (index === 0) {
      return {
        day: 1,
        title: `Arrival in ${place}`,
        description: `Airport/station pickup and hotel check-in. Evening at leisure to explore ${place}.`,
        meals: "Dinner",
        transport: "Private transfer",
      };
    }
    if (index === days - 1) {
      return {
        day: index + 1,
        title: `Departure from ${place}`,
        description: `Breakfast, check-out and transfer to the airport/station for your onward journey.`,
        meals: "Breakfast",
        transport: "Private transfer",
      };
    }
    return {
      day: index + 1,
      title: `${place} sightseeing & experiences`,
      description: `${travelerType || "Leisure"} day in ${place} covering key attractions, local culture and free time for shopping.`,
      meals: "Breakfast",
      transport: "Sightseeing transfers",
    };
  });
}

function collectPdf(stream: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk: Buffer | Uint8Array) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", (error) => reject(error));
    stream.end();
  });
}

function defaultCaption(type: FlowDocumentType, lead: DocumentLead, reference: string): string {
  const name = lead.name || "there";
  switch (type) {
    case "quotation":
      return `Namaste ${name}, aapki quotation ${reference}${lead.destination ? ` (${lead.destination})` : ""} taiyar hai. PDF attach kar diya hai — koi bhi sawal ho to batayein.`;
    case "invoice":
      return `Namaste ${name}, aapka invoice ${reference} attach hai. Payment ya kisi bhi detail ke liye humein message karein.`;
    case "itinerary":
      return `Namaste ${name}, aapka detailed itinerary ${reference}${lead.destination ? ` (${lead.destination})` : ""} attach hai.`;
    case "package":
      return `Namaste ${name}, aapka package proposal ${reference}${lead.destination ? ` (${lead.destination})` : ""} attach hai.`;
  }
}

type GeneratedDocument = {
  recordId: string;
  reference: string;
  filename: string;
  stream: PDFKit.PDFDocument;
};

async function createDocumentRecord(
  input: GenerateDocumentInput,
): Promise<GeneratedDocument> {
  const { organizationId, lead, documentType, answers } = input;
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { name: true, currency: true },
  });
  if (!organization) throw new Error("Organization not found");
  const currency = organization.currency || "INR";
  const destination = lead.destination || answerByField(answers, "destination") || "";
  const name = lead.name || "WhatsApp customer";
  const email = lead.email || "";
  const phone = lead.phone || input.phone;
  const pax =
    lead.pax ??
    parseAmount(answerByField(answers, "pax", "travellers", "travelers", "adults")) ??
    1;
  const adults = lead.adults ?? pax ?? 1;
  const children = lead.children ?? 0;
  const amountAnswer = answerByField(answers, "amount", "price", "total", "packageprice", "quoteamount");
  const amount = lead.budget ?? parseAmount(amountAnswer) ?? 0;
  const startDate =
    normaliseDate(lead.startDate) ||
    normaliseDate(answerByField(answers, "tripStartDate", "travelDate", "startDate")) ||
    todayIso();
  const endDate =
    normaliseDate(lead.endDate) ||
    normaliseDate(answerByField(answers, "tripEndDate", "endDate")) ||
    "";
  const dayCount =
    daysBetween(startDate, endDate) ??
    parseAmount(answerByField(answers, "days", "duration")) ??
    4;
  const nights = Math.max(0, dayCount - 1);
  const itineraryDays = buildItineraryDays(destination || "your destination", dayCount, lead.travelerType);
  const inclusions = [
    "Accommodation as per selected category",
    "Daily breakfast",
    "Airport / station transfers",
    "Sightseeing as per itinerary",
    "All applicable taxes (unless stated otherwise)",
  ];
  const exclusions = [
    "Airfare / train fare unless mentioned",
    "Personal expenses, shopping and tips",
    "Optional activities and meals not listed",
    "Anything not mentioned in inclusions",
  ];
  const baseMeta = {
    source: "whatsapp-flow",
    flowId: input.flowId,
    flowName: input.flowName,
    conversationId: input.conversationId,
    ...(lead.id ? { leadId: lead.id } : {}),
    autoGenerated: true,
  };
  const recordBase = {
    organizationId,
    detail: `${documentType} for ${destination || "your trip"}`,
    destination,
    date: startDate,
    amount,
    currency,
    email,
    phone,
    source: "WhatsApp",
    pax: Math.max(1, Math.round(pax)),
    notes: `Auto-generated by WhatsApp flow "${input.flowName}" for ${name}.`,
  };

  if (documentType === "quotation") {
    const quotationModule = MODULES.find((module) => module.id === "quotations");
    if (!quotationModule) throw new Error("Quotations module is not configured");
    const reference = await nextReference(organizationId, quotationModule);
    const extra: Record<string, unknown> = {
      gstRate: 0,
      quoteItems:
        amount > 0
          ? [
              {
                label: `${destination || "Travel"} package — ${Math.max(1, Math.round(pax))} traveller(s)`,
                qty: 1,
                rate: amount,
                gstRate: 0,
              },
            ]
          : [],
      itineraryDays,
      inclusions,
      exclusions,
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
      pax,
    };
    const record = await prisma.record.create({
      data: {
        ...recordBase,
        moduleId: "quotations",
        tab: "All quotations",
        reference,
        name: `${destination || "Travel"} quotation — ${name}`,
        status: "Sent",
        extra: stringifyJson(extra),
        meta: stringifyJson(baseMeta),
      },
    });
    const pdf = await generateQuotationPdf({ organizationId, reference: record.reference });
    return { recordId: record.id, reference: record.reference, filename: pdf.filename, stream: pdf.stream };
  }

  if (documentType === "invoice") {
    const invoiceDate = todayIso();
    const prefix = await invoiceNumberPrefix(organizationId);
    const reference = await nextInvoiceNumber(organizationId, invoiceDate, prefix);
    const extra: Record<string, unknown> = {
      gstRate: 0,
      quoteItems:
        amount > 0
          ? [
              {
                label: `${destination || "Travel"} package — ${Math.max(1, Math.round(pax))} traveller(s)`,
                qty: 1,
                rate: amount,
                gstRate: 0,
              },
            ]
          : [],
    };
    const record = await prisma.record.create({
      data: {
        ...recordBase,
        moduleId: "finance",
        tab: "Invoices",
        reference,
        name: `${destination || "Travel"} invoice — ${name}`,
        date: invoiceDate,
        status: "Sent",
        extra: stringifyJson(extra),
        meta: stringifyJson(baseMeta),
      },
    });
    const pdf = await generateInvoicePdf({ organizationId, reference: record.reference });
    return { recordId: record.id, reference: record.reference, filename: pdf.filename, stream: pdf.stream };
  }

  if (documentType === "itinerary") {
    const itineraryModule = MODULES.find((module) => module.id === "itineraries");
    if (!itineraryModule) throw new Error("Itineraries module is not configured");
    const reference = await nextReference(organizationId, itineraryModule);
    const extra: Record<string, unknown> = {
      dest: destination,
      duration: `${dayCount}D/${nights}N`,
      nights,
      pax: Math.max(1, Math.round(pax)),
      startDate,
      endDate,
      locations: destination,
      itineraryDays,
      inclusions,
      exclusions,
    };
    const record = await prisma.record.create({
      data: {
        ...recordBase,
        moduleId: "itineraries",
        tab: "All itineraries",
        reference,
        name: `${destination || "Travel"} itinerary — ${name}`,
        status: "Sent",
        extra: stringifyJson(extra),
        meta: stringifyJson(baseMeta),
      },
    });
    const pdf = await generateItineraryPdf({ organizationId, recordId: record.id });
    return { recordId: record.id, reference: record.reference, filename: pdf.filename, stream: pdf.stream };
  }

  // package
  const packageModule = MODULES.find((module) => module.id === "packages");
  if (!packageModule) throw new Error("Packages module is not configured");
  const reference = await nextReference(organizationId, packageModule);
  const extra: Record<string, unknown> = {
    name: `${destination || "Custom"} ${nights}N/${dayCount}D package`,
    destination,
    nights,
    days: dayCount,
    startDate,
    endDate,
    adults: Math.max(1, Math.round(adults)),
    children: Math.max(0, Math.round(children)),
    price: amount,
    totalCost: amount,
    gstRate: 0,
    gstInclusive: true,
    advancePct: 30,
    itinerary: itineraryDays,
    inclusions,
    exclusions,
    highlights: [
      destination ? `Curated ${destination} itinerary` : "Curated holiday itinerary",
      "Handpicked stays and transfers",
      "Flexible dates and customisation",
    ],
    terms:
      "Package is subject to availability at the time of confirmation. Standard cancellation policy applies. Rates may change during peak season or blackout dates.",
    notes: `Prepared for ${name} by ${organization.name}.`,
  };
  const record = await prisma.record.create({
    data: {
      ...recordBase,
      moduleId: "packages",
      tab: "Tour packages",
      reference,
      name: `${destination || "Custom"} ${nights}N/${dayCount}D package`,
      status: "Published",
      extra: stringifyJson(extra),
      meta: stringifyJson(baseMeta),
    },
  });
  const pdf = await generatePackagePdf({ organizationId, reference: record.reference, mode: "proposal" });
  return { recordId: record.id, reference: record.reference, filename: pdf.filename, stream: pdf.stream };
}

export async function generateAndSendWhatsAppDocument(
  input: GenerateDocumentInput,
): Promise<GenerateDocumentResult> {
  const generated = await createDocumentRecord(input);
  const buffer = await collectPdf(generated.stream);
  const safeRef = generated.reference.replace(/[^a-zA-Z0-9_-]/g, "") || generated.recordId;
  const filename = `${safeRef}-${input.documentType}.pdf`;
  const storedName = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}.pdf`;
  const storage = getUploadStorage();
  await storage.save(storedName, buffer, "application/pdf");

  const attachment = await prisma.attachment.create({
    data: {
      organizationId: input.organizationId,
      moduleId: "inbox",
      recordId: input.conversationId,
      filename,
      storedName,
      mimeType: "application/pdf",
      size: buffer.length,
      scanStatus: "generated:clean",
      scannedAt: new Date(),
    },
  });

  const caption =
    input.caption.trim() ||
    defaultCaption(input.documentType, input.lead, generated.reference);

  let media: { status: string; providerRef?: string; error?: string };
  try {
    media = await sendWhatsAppMedia({
      organizationId: input.organizationId,
      to: input.phone,
      attachmentId: attachment.id,
      caption,
    });
  } catch (error) {
    media = {
      status: "failed",
      error: error instanceof Error ? error.message : String(error),
    };
  }

  let delivery = media.status;
  let providerRef = media.providerRef;
  let deliveryError = media.error;
  let body = caption;

  // If the document could not be delivered, still message the customer with
  // the document reference so the conversation does not go silent.
  if (media.status !== "sent") {
    const fallbackBody = `${caption}\n\n📄 ${filename}`;
    try {
      const fallback = await sendWhatsApp({
        organizationId: input.organizationId,
        to: input.phone,
        body: fallbackBody,
        template: "bot-flow",
        relatedReference: input.flowId,
      });
      delivery = fallback.status;
      providerRef = fallback.providerRef ?? providerRef;
      body = fallbackBody;
    } catch (error) {
      deliveryError = deliveryError ?? (error instanceof Error ? error.message : String(error));
    }
  }

  const message = await prisma.message.create({
    data: {
      conversationId: input.conversationId,
      direction: "out",
      channel: "WhatsApp",
      body,
      sentByName: "Automation",
      meta: JSON.stringify({
        botFlowId: input.flowId,
        botFlowName: input.flowName,
        botStepId: input.stepId,
        botStepIndex: input.stepIndex,
        botStepType: "document",
        documentType: input.documentType,
        recordId: generated.recordId,
        reference: generated.reference,
        attachmentId: attachment.id,
        filename,
        mimeType: "application/pdf",
        providerRef: providerRef ?? null,
        delivery,
        ...(deliveryError ? { error: deliveryError } : {}),
      }),
    },
  });

  await prisma.conversation.update({
    where: { id: input.conversationId },
    data: { lastMessageAt: new Date() },
  });

  emitToOrg(input.organizationId, "message:new", {
    id: message.id,
    conversationId: input.conversationId,
    direction: "out",
    channel: "WhatsApp",
    body,
    sentBy: "Automation",
    createdAt: message.createdAt.toISOString(),
    delivery,
    meta: {
      botFlowId: input.flowId,
      botStepId: input.stepId,
      botStepType: "document",
      documentType: input.documentType,
      recordId: generated.recordId,
      reference: generated.reference,
      attachmentId: attachment.id,
      filename,
      delivery,
    },
  });

  const label =
    input.documentType.charAt(0).toUpperCase() + input.documentType.slice(1);
  await createNotification({
    organizationId: input.organizationId,
    title: `${label} ${generated.reference} sent on WhatsApp`,
    body: `${input.lead.name || input.phone} ko WhatsApp flow "${input.flowName}" se ${input.documentType} PDF bheja gaya (${delivery}).`,
    moduleId: "inbox",
    recordId: input.conversationId,
    level: delivery === "sent" ? "success" : "warning",
  }).catch(() => undefined);

  return {
    recordId: generated.recordId,
    reference: generated.reference,
    filename,
    attachmentId: attachment.id,
    delivery,
    ...(deliveryError ? { error: deliveryError } : {}),
  };
}

/** Exposed for tests/other services: reads a record's extra as JSON safely. */
export function parseDocumentExtra(raw: string | null | undefined): Record<string, unknown> {
  return parseJson<Record<string, unknown>>(raw ?? "{}", {});
}
