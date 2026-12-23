/**
 * Ready-made campaign templates for the Campaigns page.
 *
 * Every template is travel-specific and uses only the {{variables}} that the
 * campaign sender can fill from the CRM record (name, destination, amount,
 * dates, reference...). A user can use them as-is, save them to the workspace
 * and edit them, or start from a blank template.
 */

export type CampaignChannel = "whatsapp" | "sms" | "email";

export type TemplateCategory =
  | "marketing"
  | "utility"
  | "authentication"
  | "follow-up"
  | "reminder"
  | "payment";

export type TemplateLanguage = "en" | "hi" | "mr" | "ta";

export type PrebuiltTemplate = {
  id: string;
  channel: CampaignChannel;
  name: string;
  category: TemplateCategory;
  language: TemplateLanguage;
  /** Email subject line (stored as headerText for Email templates). */
  subject?: string;
  header?: string;
  footer?: string;
  body: string;
  description: string;
};

export const CHANNEL_OPTIONS: Array<{
  value: CampaignChannel;
  label: string;
  apiChannel: "WhatsApp" | "SMS" | "Email";
  description: string;
}> = [
  {
    value: "whatsapp",
    label: "WhatsApp",
    apiChannel: "WhatsApp",
    description: "Meta-approved template + opted-in contact required.",
  },
  {
    value: "sms",
    label: "SMS",
    apiChannel: "SMS",
    description: "MSG91 / Gupshup / Twilio provider required.",
  },
  {
    value: "email",
    label: "Email",
    apiChannel: "Email",
    description: "SMTP / Gmail / Microsoft account required; unsubscribe link auto-added.",
  },
];

export const apiChannelFor = (channel: CampaignChannel): "WhatsApp" | "SMS" | "Email" =>
  CHANNEL_OPTIONS.find((option) => option.value === channel)?.apiChannel ?? "WhatsApp";

export const channelLabel = (channel: CampaignChannel): string =>
  CHANNEL_OPTIONS.find((option) => option.value === channel)?.label ?? channel;

export const TEMPLATE_CATEGORIES: Array<{ value: TemplateCategory; label: string }> = [
  { value: "marketing", label: "Marketing" },
  { value: "utility", label: "Utility" },
  { value: "follow-up", label: "Follow-up" },
  { value: "reminder", label: "Reminder" },
  { value: "payment", label: "Payment" },
  { value: "authentication", label: "Authentication" },
];

export const TEMPLATE_LANGUAGES: Array<{ value: TemplateLanguage; label: string }> = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "mr", label: "Marathi" },
  { value: "ta", label: "Tamil" },
];

/** Variables supported by the campaign sender (see services/campaigns.ts). */
export const TEMPLATE_VARIABLES = [
  "name",
  "destination",
  "price",
  "amount",
  "dates",
  "reference",
  "expiry",
  "phone",
  "email",
] as const;

export const SAMPLE_VARIABLES: Record<string, string> = {
  name: "Rahul Sharma",
  destination: "Bali",
  price: "₹24,999",
  amount: "₹24,999",
  dates: "15–20 Jan",
  reference: "LD-1042",
  expiry: "31 Dec",
  phone: "+91 98765 43210",
  email: "rahul@example.com",
};

export function templateVariables(body: string): string[] {
  return Array.from(new Set(Array.from(body.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g), (match) => match[1]!)));
}

export function fillTemplate(body: string, values: Record<string, string> = SAMPLE_VARIABLES): string {
  return body.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (whole, key: string) => values[key] ?? whole);
}

/** Approximate SMS billing segments (GSM 160/153, Unicode 70/67). */
export function smsSegments(body: string): number {
  const unicode = /[^\x00-\x7F]/.test(body);
  const single = unicode ? 70 : 160;
  const multi = unicode ? 67 : 153;
  if (body.length <= single) return 1;
  return Math.ceil(body.length / multi);
}

export const PREBUILT_TEMPLATES: PrebuiltTemplate[] = [
  /* ------------------------------- WhatsApp ------------------------------- */
  {
    id: "wa-festive-offer",
    channel: "whatsapp",
    name: "Festive Offer Blast",
    category: "marketing",
    language: "en",
    header: "Festive Getaway Offer",
    footer: "Reply STOP to opt out",
    description: "Seasonal offer broadcast with destination, price and expiry date.",
    body: "Namaste {{name}}! 🎉 {{destination}} ke liye hamara festive offer live hai — {{price}} se shuru. Valid till {{expiry}}.\n\nAaj hi reply karein aur apni dates lock karein!",
  },
  {
    id: "wa-package-launch",
    channel: "whatsapp",
    name: "New Package Launch",
    category: "marketing",
    language: "en",
    header: "New Tour Package",
    footer: "Reply STOP to opt out",
    description: "Announce a new destination package to warm leads and past customers.",
    body: "Namaste {{name}}! Humne naya {{destination}} package launch kiya hai — {{price}} se shuru, breakfast aur transfers included.\n\nDetails ke liye reply YES karein.",
  },
  {
    id: "wa-weekend-getaway",
    channel: "whatsapp",
    name: "Weekend Getaway",
    category: "marketing",
    language: "en",
    header: "Weekend Escape",
    footer: "Reply STOP to opt out",
    description: "Short weekend deal for quick conversions.",
    body: "{{name}}, weekend ke liye plan bana rahe ho? {{destination}} ka 3D/2N getaway {{price}} se available hai.\n\nLimited seats — reply BOOK karein.",
  },
  {
    id: "wa-quotation-followup",
    channel: "whatsapp",
    name: "Quotation Follow-up",
    category: "follow-up",
    language: "en",
    description: "Nudge leads who received a quotation but have not replied.",
    body: "Namaste {{name}}, aapki {{destination}} quotation ({{reference}}) bheji thi. Koi sawal ho ya dates change karni ho to batayein — hum update kar denge.",
  },
  {
    id: "wa-payment-reminder",
    channel: "whatsapp",
    name: "Payment Reminder",
    category: "payment",
    language: "en",
    description: "Remind customers about a pending booking payment.",
    body: "Namaste {{name}}, aapki booking {{reference}} ke liye {{amount}} ka payment pending hai. Due date {{dates}}. Payment ke baad confirmation share kar denge. Dhanyavaad!",
  },
  {
    id: "wa-itinerary-ready",
    channel: "whatsapp",
    name: "Itinerary Ready",
    category: "utility",
    language: "en",
    description: "Tell the customer their itinerary PDF is ready.",
    body: "Namaste {{name}}, aapka {{destination}} itinerary ({{dates}}) taiyar hai! PDF aapko WhatsApp par bhej diya gaya hai. Changes chahiye to reply karein.",
  },
  {
    id: "wa-booking-confirmed",
    channel: "whatsapp",
    name: "Booking Confirmation",
    category: "utility",
    language: "en",
    description: "Confirm a booking with reference and travel dates.",
    body: "Great news {{name}}! Aapki {{destination}} trip ({{dates}}) confirm ho gayi hai. Booking ref: {{reference}}. Travel details hum jald share karenge. Happy journey! ✈️",
  },
  {
    id: "wa-reengage-enquiry",
    channel: "whatsapp",
    name: "Re-engage Enquiry",
    category: "follow-up",
    language: "en",
    description: "Win back old enquiries with a fresh offer.",
    body: "Namaste {{name}}, aapne {{destination}} trip ke liye poocha tha. Abhi kuch special rates chal rahe hain — {{price}} se. Kya main aapko latest plan bhej doon?",
  },

  /* --------------------------------- SMS ---------------------------------- */
  {
    id: "sms-offer-alert",
    channel: "sms",
    name: "Offer Alert SMS",
    category: "marketing",
    language: "en",
    description: "Short promotional SMS that fits one segment.",
    body: "Hi {{name}}, {{destination}} festive offer live at {{price}}. Valid till {{expiry}}. Reply YES for details. Reply STOP to opt out.",
  },
  {
    id: "sms-quotation-followup",
    channel: "sms",
    name: "Quotation Follow-up SMS",
    category: "follow-up",
    language: "en",
    description: "Quick nudge when a quotation is waiting for a reply.",
    body: "Hi {{name}}, your {{destination}} quotation {{reference}} is ready. Reply or call to confirm. - Travel Desk",
  },
  {
    id: "sms-payment-reminder",
    channel: "sms",
    name: "Payment Reminder SMS",
    category: "payment",
    language: "en",
    description: "Payment reminder with amount, reference and due date.",
    body: "Hi {{name}}, payment of {{amount}} for booking {{reference}} is pending. Due {{dates}}. Pay now or call us. - Travel Desk",
  },
  {
    id: "sms-booking-confirmed",
    channel: "sms",
    name: "Booking Confirmed SMS",
    category: "utility",
    language: "en",
    description: "Confirm the trip and share the booking reference.",
    body: "Hi {{name}}, your {{destination}} trip ({{dates}}) is confirmed. Ref {{reference}}. Details will follow on WhatsApp. Happy journey!",
  },
  {
    id: "sms-enquiry-followup",
    channel: "sms",
    name: "Enquiry Follow-up SMS",
    category: "follow-up",
    language: "en",
    description: "Let a new enquiry know an expert will call.",
    body: "Hi {{name}}, thanks for your {{destination}} enquiry. Our travel expert will call you shortly. Reply STOP to opt out.",
  },

  /* -------------------------------- Email --------------------------------- */
  {
    id: "email-festive-offer",
    channel: "email",
    name: "Festive Offer Email",
    category: "marketing",
    language: "en",
    subject: "{{destination}} festive offer — {{price}}",
    description: "Promotional email with offer highlights and expiry.",
    body: "Hi {{name}},\n\nThis season, plan your {{destination}} getaway with us. Our festive offer starts at {{price}} and includes stays, transfers and daily breakfast.\n\nOffer valid till {{expiry}}. Reply to this email or WhatsApp us at {{phone}} to lock your dates.\n\nWarm regards,\nTravel Desk",
  },
  {
    id: "email-quotation-followup",
    channel: "email",
    name: "Quotation Follow-up Email",
    category: "follow-up",
    language: "en",
    subject: "Your {{destination}} quotation ({{reference}})",
    description: "Polite follow-up on a quotation with an offer to revise.",
    body: "Hi {{name}},\n\nI wanted to follow up on the {{destination}} quotation we prepared for you (ref {{reference}}). I have attached it again for convenience.\n\nIf you would like to adjust the dates, hotels or budget, just reply to this email and I will revise it.\n\nBest regards,\nTravel Desk",
  },
  {
    id: "email-itinerary-ready",
    channel: "email",
    name: "Itinerary Ready Email",
    category: "utility",
    language: "en",
    subject: "Your {{destination}} itinerary — {{dates}}",
    description: "Share a day-by-day itinerary and ask for changes.",
    body: "Hi {{name}},\n\nYour personalised {{destination}} itinerary for {{dates}} is ready. It covers day-by-day sightseeing, stays, transfers and meals.\n\nPlease review it and let us know if you want any changes before we hold your bookings.\n\nHappy travels,\nTravel Desk",
  },
  {
    id: "email-payment-reminder",
    channel: "email",
    name: "Payment Reminder Email",
    category: "payment",
    language: "en",
    subject: "Payment reminder — booking {{reference}}",
    description: "Payment reminder with amount, due date and next steps.",
    body: "Dear {{name}},\n\nThis is a friendly reminder that {{amount}} for booking {{reference}} is due on {{dates}}.\n\nYou can reply to this email for the payment link or bank details. Once received, we will share your confirmation and vouchers.\n\nThank you,\nTravel Desk",
  },
  {
    id: "email-booking-confirmed",
    channel: "email",
    name: "Booking Confirmation Email",
    category: "utility",
    language: "en",
    subject: "Booking confirmed — {{destination}} ({{reference}})",
    description: "Send a confirmation email after payment is received.",
    body: "Hi {{name}},\n\nGreat news! Your trip to {{destination}} for {{dates}} is confirmed. Your booking reference is {{reference}}.\n\nWe will send your detailed itinerary, vouchers and travel checklist before departure. For anything urgent, simply reply to this email.\n\nBon voyage!\nTravel Desk",
  },
  {
    id: "email-winback",
    channel: "email",
    name: "Win-back Offer Email",
    category: "marketing",
    language: "en",
    subject: "We saved a special rate for your {{destination}} trip",
    description: "Re-engage old enquiries with a new price.",
    body: "Hi {{name}},\n\nYou enquired about {{destination}} a while ago — we have a new offer starting at {{price}}. If your travel plans are still open, reply to this email and we will block the best dates for you.\n\nLooking forward to planning your trip,\nTravel Desk",
  },
];

export const prebuiltTemplatesFor = (channel: CampaignChannel): PrebuiltTemplate[] =>
  PREBUILT_TEMPLATES.filter((template) => template.channel === channel);
