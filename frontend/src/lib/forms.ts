/**
 * Lead-form definitions for the Form Builder.
 *
 * A form is a plain JSON object stored per organisation, so the same definition
 * renders inside the builder preview, on the hosted page and inside an iframe
 * on the client's own website. Submissions are posted to the existing public
 * lead endpoint, which creates a real lead in the CRM.
 */

export type FormFieldType =
  | "text"
  | "email"
  | "tel"
  | "number"
  | "date"
  | "select"
  | "textarea";

export type FormFieldMapping =
  | "name"
  | "email"
  | "phone"
  | "destination"
  | "travellers"
  | "budget"
  | "notes"
  | "custom";

export type FormField = {
  id: string;
  key: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  placeholder?: string;
  options?: string[];
  mapTo: FormFieldMapping;
};

export type LeadForm = {
  id: string;
  name: string;
  slug: string;
  orgSlug: string;
  companyName: string;
  title: string;
  description: string;
  submitLabel: string;
  successMessage: string;
  accent: string;
  fields: FormField[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 48) || "travel-enquiry";
}

let fieldSeq = 0;

export function newField(partial: Partial<FormField> = {}): FormField {
  fieldSeq += 1;
  const label = partial.label ?? "New question";
  return {
    id: `fld_${Date.now()}_${fieldSeq}`,
    key: partial.key ?? (slugify(label).replace(/-/g, "_") || `field_${fieldSeq}`),
    label,
    type: partial.type ?? "text",
    required: partial.required ?? false,
    mapTo: partial.mapTo ?? "custom",
    ...(partial.placeholder ? { placeholder: partial.placeholder } : {}),
    ...(partial.options ? { options: partial.options } : {}),
  };
}

/** Name and email are fixed because the CRM lead record needs both. */
export function defaultFormFields(): FormField[] {
  return [
    newField({ label: "Full name", key: "full_name", type: "text", required: true, mapTo: "name", placeholder: "Your full name" }),
    newField({ label: "Email", key: "email", type: "email", required: true, mapTo: "email", placeholder: "you@example.com" }),
    newField({ label: "Phone / WhatsApp", key: "phone", type: "tel", required: true, mapTo: "phone", placeholder: "+91 98765 43210" }),
    newField({ label: "Destination", key: "destination", type: "text", required: false, mapTo: "destination", placeholder: "Bali, Dubai, Kashmir…" }),
    newField({ label: "Travellers", key: "travellers", type: "number", required: false, mapTo: "travellers", placeholder: "2" }),
    newField({ label: "Travel month", key: "travel_month", type: "date", required: false, mapTo: "custom" }),
    newField({ label: "Budget per person (₹)", key: "budget", type: "number", required: false, mapTo: "budget", placeholder: "75000" }),
    newField({ label: "Anything we should know?", key: "message", type: "textarea", required: false, mapTo: "notes", placeholder: "Honeymoon, kids, dietary needs…" }),
  ];
}

export function newForm(orgSlug: string, companyName: string): LeadForm {
  const now = new Date().toISOString();
  return {
    id: `form_${Date.now()}`,
    name: "New enquiry form",
    slug: "travel-enquiry",
    orgSlug,
    companyName,
    title: "Plan your next trip with us",
    description: "Tell us where you want to go and our travel consultant will send a personalised plan within one working day.",
    submitLabel: "Send my enquiry",
    successMessage: "Thank you! Your enquiry is with our travel desk — we will reply within one working day.",
    accent: "#4f46e5",
    fields: defaultFormFields(),
    published: false,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Turns form values into the payload the public lead endpoint accepts.
 * Unmapped answers are appended to the lead notes so nothing is lost.
 */
export function buildLeadPayload(form: LeadForm, values: Record<string, string>): Record<string, unknown> {
  const byMapping = (mapping: FormFieldMapping) => {
    const field = form.fields.find((entry) => entry.mapTo === mapping);
    return field ? (values[field.id] ?? "").trim() : "";
  };

  /*
   * Older saved forms marked Budget as "custom", so recognise it by key/label
   * too. Otherwise the answer stayed in the notes while the Budget column read
   * ₹0 — the mismatch people noticed on the Leads screen.
   */
  const budgetField =
    form.fields.find((field) => field.mapTo === "budget") ??
    form.fields.find((field) => field.key === "budget" || /^budget\b/i.test(field.label));

  const extras: string[] = [];
  for (const field of form.fields) {
    if (field.mapTo !== "custom" || field.id === budgetField?.id) continue;
    const value = (values[field.id] ?? "").trim();
    if (value) extras.push(`${field.label}: ${value}`);
  }

  const baseNotes = byMapping("notes");
  const notes = [baseNotes, extras.length ? extras.join("\n") : ""].filter(Boolean).join("\n\n");
  const travellers = Number(byMapping("travellers"));
  const budget = Number(budgetField ? (values[budgetField.id] ?? "").trim() : "");

  return {
    name: byMapping("name"),
    email: byMapping("email"),
    phone: byMapping("phone"),
    destination: byMapping("destination"),
    ...(Number.isFinite(travellers) && travellers > 0 ? { travellers } : {}),
    ...(Number.isFinite(budget) && budget > 0 ? { budget } : {}),
    ...(notes ? { notes } : {}),
  };
}

export function formPublicPath(form: LeadForm): string {
  return `/f/${form.orgSlug}/${form.slug}`;
}

export function embedSnippet(form: LeadForm, origin: string): string {
  const src = `${origin}${formPublicPath(form)}`;
  return `<iframe\n  src="${src}"\n  title="${form.title.replace(/"/g, "&quot;")}"\n  width="100%"\n  height="760"\n  style="border:0;border-radius:16px;max-width:720px"\n  loading="lazy"\n></iframe>`;
}
