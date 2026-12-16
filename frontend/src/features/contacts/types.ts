/**
 * Contacts & Companies — domain types.
 *
 * Models customer people, the companies they belong to, tags, and a
 * communication/activity timeline. Contacts link to companies by id so the
 * two views stay in sync.
 */

export type ContactStatus = "Active" | "Inactive" | "Prospect";
export type Channel = "WhatsApp" | "Call" | "Email";
export type CompanyStatus = "Active" | "Inactive" | "Prospect";
export type CompanySize = "1-10" | "11-50" | "51-200" | "201-1000" | "1000+";

export const CONTACT_STATUSES: ContactStatus[] = ["Active", "Inactive", "Prospect"];
export const CHANNELS: Channel[] = ["WhatsApp", "Call", "Email"];
export const COMPANY_STATUSES: CompanyStatus[] = ["Active", "Inactive", "Prospect"];
export const COMPANY_SIZES: CompanySize[] = ["1-10", "11-50", "51-200", "201-1000", "1000+"];
export const TRAVELLER_TYPES = ["Adult", "Child", "Infant"] as const;
export type TravellerType = (typeof TRAVELLER_TYPES)[number];

export type ActivityType = "Call" | "WhatsApp" | "Email" | "Meeting" | "Note";

export type Activity = {
  id: number;
  contactId: number;
  type: ActivityType;
  title: string;
  description: string;
  date: string;
  time: string;
  by: string;
  outcome: string;
};

export type Contact = {
  id: number;
  backendId?: string;
  name: string;
  phone: string;
  email: string;
  companyId: number;
  company: string;
  designation: string;
  city: string;
  country: string;
  tags: string[];
  source: string;
  status: ContactStatus;
  preferred: Channel;
  birthday: string;
  anniversary: string;
  lastContact: string;
  notes: string;
  leads: number;
  bookings: number;
  revenue: number;
  gstin: string;
  /** Traveller profile — used by visa applications and ticket issuance. */
  passportNumber?: string;
  passportExpiry?: string;
  nationality?: string;
  travellerType?: TravellerType;
};

export type Company = {
  id: number;
  backendId?: string;
  name: string;
  industry: string;
  gstin: string;
  pan: string;
  website: string;
  phone: string;
  email: string;
  billingAddress: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  size: CompanySize;
  status: CompanyStatus;
  accountManager: string;
  contacts: number;
  openLeads: number;
  bookings: number;
  revenue: number;
  outstanding: number;
  tags: string[];
  notes: string;
  travelPolicy: string;
  costCentres: string[];
  gstApplicable: boolean;
  paymentTerms: string;
};

export type Tag = {
  id: number;
  name: string;
  tone: string;
  usage: number;
};

export type OutstandingInvoice = {
  id: number;
  companyId: number;
  invoiceNo: string;
  amount: number;
  date: string;
  dueDate: string;
  daysOverdue: number;
  bucket: "Current" | "1-30" | "31-60" | "60+";
};
