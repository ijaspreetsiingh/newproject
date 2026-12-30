/**
 * Wire types for the Traveldesk API (`/api/v1`).
 *
 * These mirror the DTOs the Express backend actually returns. Keep them close
 * to the server: the UI-facing types live in `adapters.ts`, which translate a
 * backend row into the shape the existing screens already render.
 */

export type ApiSuccess<T> = { success: true; data: T };

export type ApiFailure = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
};

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type Paginated<T> = {
  items: T[];
  meta: PaginationMeta;
};

/** The generic workspace record every module (leads, bookings, finance…) stores. */
export type RecordDto = {
  id: string;
  moduleId: string;
  tab: string | null;
  reference: string;
  name: string;
  detail: string;
  destination: string;
  owner: string;
  ownerId: string | null;
  branch: string;
  branchId: string | null;
  date: string;
  amount: number;
  currency: string;
  status: string;
  stage: string | null;
  pax: number | null;
  email: string;
  phone: string;
  source: string;
  notes: string;
  extra: Record<string, unknown>;
  meta: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type RecordInput = {
  name: string;
  reference?: string;
  detail?: string;
  destination?: string;
  owner?: string;
  branch?: string;
  date?: string;
  amount?: number;
  currency?: string;
  status?: string;
  stage?: "Hot" | "Warm" | "Cold" | null;
  pax?: number | null;
  email?: string;
  phone?: string;
  source?: string;
  notes?: string;
  tab?: string;
  extra?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  expectedUpdatedAt?: string;
};

export type ModuleDef = {
  id: string;
  name: string;
  group: string;
  tabs: string[];
  description: string;
  noun: string;
  special?: string;
  statuses: string[];
  prefix: string;
};

export type ModuleFacets = {
  tabs: string[];
  statuses: string[];
  owners: string[];
  branches: string[];
  sources: string[];
  statusCounts: Record<string, number>;
  ownerCounts: Record<string, number>;
};

export type ModuleStats = {
  moduleId: string;
  total: number;
  active: number;
  awaiting: number;
  hot: number;
  unassigned: number;
  contractValue: number;
  collected: number | null;
  variant: string;
  breakdown: Array<{ status: string; count: number; amount: number }>;
};

export type RecordQuery = {
  page?: number;
  pageSize?: number;
  q?: string;
  search?: string;
  status?: string;
  stage?: string;
  source?: string;
  owner?: string;
  unassigned?: string;
  branch?: string;
  tab?: string;
  from?: string;
  to?: string;
  sort?: string;
  order?: "asc" | "desc";
  includeDeleted?: string;
};

export type TaskDto = {
  id: string;
  title: string;
  type: string;
  owner: string;
  ownerId: string | null;
  date: string;
  priority: "Low" | "Normal" | "High" | "Urgent";
  done: boolean;
  state: "Overdue" | "Due Today" | "Upcoming" | "Completed";
  relatedModule: string | null;
  relatedRecordId: string | null;
  outcome: string;
  notes: string;
  contactPhone: string;
  createdAt: string;
};

export type TaskInput = {
  title: string;
  type?: string;
  owner?: string;
  date: string;
  priority?: "Low" | "Normal" | "High" | "Urgent";
  done?: boolean;
  relatedModule?: string;
  relatedRecordId?: string;
  outcome?: string;
  notes?: string;
  contactPhone?: string;
};

export type TaskSummary = {
  open: number;
  overdue: number;
  today: number;
  done: number;
};

export type Permissions = {
  modules: string[] | "*";
  actions: string[] | "*";
};

export type Organization = {
  id: string;
  name: string;
  slug: string;
  customDomain: string | null;
  legalName: string;
  gstin: string;
  supportEmail: string;
  phone: string;
  address: string;
  currency: string;
  financialYear: string;
  timezone: string;
  language: string;
  plan: string;
  planStatus: string;
  logoUrl: string;
  brandColor: string;
  settings: string;
  createdAt: string;
  updatedAt: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  emailVerified?: boolean;
  lastLoginAt?: string | null;
  isPlatformAdmin?: boolean;
  twoFactorEnabled?: boolean;
  twoFactorRequired?: boolean;
};

export type MeResponse = {
  user: AuthUser;
  organization: Organization;
  membership: {
    roleKey: string;
    branchId: string | null;
    branchScoped: boolean;
  };
  permissions: Permissions;
};

export type LoginResponse = {
  /** Tokens are delivered as HttpOnly cookies; optional only for older servers. */
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
  organization?: Organization;
  user?: AuthUser;
  membership?: {
    organizationId?: string;
    roleKey: string;
    branchId: string | null;
    branchScoped?: boolean;
  };
  permissions?: Permissions;
  emailVerified?: boolean;
  /** True when the account must verify its email before the first sign-in. */
  verificationRequired?: boolean;
  twoFactorSetupRequired?: boolean;
  twoFactorEnabled?: boolean;
  recoveryCodeUsed?: boolean;
};

export type DashboardMetrics = {
  revenue: number;
  confirmedRevenue: number;
  collected: number;
  outstanding: number;
  bookings: number;
  confirmedBookings: number;
  newLeads: number;
  quotationsSent: number;
  upcomingDepartures: number;
  openTasks: number;
  conversionRate: number;
  averageBookingValue: number;
  grossMargin: number | null;
  grossMarginPercent: number | null;
  cost: number | null;
};

export type DashboardOverview = {
  metrics: DashboardMetrics;
  revenueSeries: Array<{ month: string; revenue: number; bookings: number }>;
  pipeline: Array<{ stage: string; count: number; value: number }>;
  upcomingDepartures: Array<Record<string, unknown>>;
  attention: Array<{
    label: string;
    detail: string;
    moduleId: string;
    recordId: string;
    level: "danger" | "warning" | "info";
  }>;
  byDestination: Array<{ label: string; value: number; count?: number }>;
  byOwner: Array<{ label: string; value: number; count?: number }>;
  fx: { baseCurrency: string; rates: Record<string, number>; missingCurrencies: string[] };
};

export type DashboardCounters = {
  newLeads: number;
  pendingBookings: number;
  openTickets: number;
  tasksToday: number;
  overdueInvoices: number;
};

export type AlertDto = {
  id: string;
  title: string;
  body?: string;
  level?: "success" | "warning" | "danger" | "info";
  moduleId?: string;
  recordId?: string;
  /** Configurable CRM event key, matched against Notification Settings. */
  event?: string;
  createdAt?: string;
  read?: boolean;
};

export type ConversationSummary = {
  id: string;
  channel: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  subject: string;
  status: string;
  assignedTo: string | null;
  recordId: string | null;
  lastMessageAt: string;
  preview: string;
  /** Direction of the newest message. "in" means the customer is waiting on a reply. */
  lastDirection: "in" | "out" | "internal" | null;
  messageCount: number;
};

export type ConversationMessage = {
  id: string;
  direction: "in" | "out";
  channel: string;
  body: string;
  meta?: Record<string, unknown>;
  sentBy: string;
  createdAt: string;
  delivery: string | null;
};

export type ConversationDetail = ConversationSummary & { messages: ConversationMessage[] };

export type AttendanceEntry = {
  id: string;
  userId?: string;
  userName?: string;
  date: string;
  status?: string;
  checkIn?: string | null;
  checkOut?: string | null;
  hours?: number | null;
  notes?: string;
  [key: string]: unknown;
};

export type LeaveRequestDto = {
  id: string;
  employee?: string;
  type?: string;
  from?: string;
  to?: string;
  days?: number;
  status?: string;
  reason?: string;
  applied?: string;
  [key: string]: unknown;
};

export type CalendarEvent = {
  id: string;
  title: string;
  date: string;
  type?: string;
  meta?: Record<string, unknown>;
  [key: string]: unknown;
};

export type ReportResult = {
  rows: Array<Record<string, unknown>>;
  totals?: Record<string, number>;
  columns?: Array<{ key: string; label: string }>;
  [key: string]: unknown;
};

export type TimelineEventDto = {
  id: string;
  type: string;
  body: string;
  meta: Record<string, unknown>;
  actorId: string | null;
  actorName: string | null;
  createdAt: string;
};

export type TimelinePage = { events: TimelineEventDto[]; nextCursor: string | null };

export type RelationEdge = {
  id: string;
  kind: string;
  direction: "from" | "to";
  relatedId: string;
  related: RecordDto | null;
  createdAt: string;
};

export type CallLogDto = {
  id: string;
  contactName: string;
  contactPhone: string;
  direction: string;
  outcome: string;
  durationMinutes: number;
  notes: string;
  recordId: string | null;
  owner: string;
  calledAt: string;
};

export type CallLogInput = {
  contactName: string;
  contactPhone?: string;
  direction?: "Inbound" | "Outbound";
  outcome?: string;
  durationMinutes?: number;
  notes?: string;
  recordId?: string;
  owner?: string;
};

/** Call analytics — counted from the logged call log only, never modelled. */
export type CallAnalyticsDto = {
  days: number;
  total: number;
  answered: number;
  converted: number;
  noAnswer: number;
  connectRate: number;
  conversionRate: number;
  totalMinutes: number;
  averageMinutes: number;
  byOutcome: Array<{ outcome: string; count: number }>;
  byDirection: { Inbound: number; Outbound: number };
  byOwner: Array<{ owner: string; calls: number; converted: number; minutes: number }>;
  byHour: Array<{ hour: number; count: number }>;
  peakHour: { hour: number; count: number } | null;
};

/** One hit from the cross-module `/search` endpoint. */
export type SearchItemDto = {
  id: string;
  title: string;
  subtitle: string;
  moduleId: string;
  status?: string | null;
};

/** Hits grouped by entity family (Records, Tasks, Conversations, Team…). */
export type SearchGroupDto = {
  group: string;
  items: SearchItemDto[];
};

export type SearchResultDto = {
  query: string;
  groups: SearchGroupDto[];
};

/* ── Billing (SaaS subscription) ──────────────────────────────────────── */

/** A purchasable plan from `/billing/plans`. */
export type BillingPlanDto = {
  key: string;
  name: string;
  priceMonthly: number | string;
  priceYearly: number | string;
  currency: string;
  features: string[];
  limits: Record<string, number>;
  popular: boolean;
};

/** The tenant's live subscription state. */
export type SubscriptionDto = {
  planKey: string;
  planName: string;
  status: string;
  billingCycle: string;
  seats: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
};

/** One usage meter (seats / branches / bookings) with its plan cap. */
export type UsageMetricDto = { metric: string; used: number; limit: number | null };

export type SubscriptionResponseDto = {
  subscription: SubscriptionDto;
  plan: {
    key: string;
    name: string;
    priceMonthly: number | string;
    priceYearly: number | string;
    currency: string;
    features: string[];
    limits: Record<string, number>;
  };
  usage: UsageMetricDto[];
};

/** Billing history. Empty until a billing provider is connected. */
export type BillingInvoicesDto = {
  invoices: Array<{
    id: string;
    number: string;
    date: string;
    amount: number | string;
    currency: string;
    status: string;
    planName?: string | null;
    billingCycle?: string | null;
    periodStart?: string | null;
    periodEnd?: string | null;
    method?: string;
    notes?: string;
  }>;
  totals: { billed: number | string; outstanding?: number | string; currency: string };
  note: string;
};

/* ── Platform admin (super admin console) ───────────────────────────────── */

export type PlatformPlanDto = {
  key: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  currency: string;
  features: string[];
  limits: Record<string, number>;
  popular: boolean;
  position: number;
  subscribers: number;
  activeSubscribers: number;
  mrr: number;
};

export type PlatformAttentionDto = {
  organizationId: string;
  name: string;
  slug: string;
  planKey: string;
  status: string;
  currentPeriodEnd: string | null;
  daysLeft: number | null;
  reason: string;
  severity: "danger" | "warning" | "info";
};

export type PlatformCompanyRowDto = {
  id: string;
  name: string;
  slug: string;
  supportEmail: string;
  createdAt: string;
  members: number;
  branches: number;
  bookings: number;
  planKey: string | null;
  planName: string | null;
  status: string;
  billingCycle: string | null;
  seats: number;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  mrr: number;
  lifetimeBilled: number;
  lastActivityAt: string;
};

export type PlatformOverviewDto = {
  generatedAt: string;
  totals: {
    organizations: number;
    members: number;
    bookings: number;
    newCompanies30d: number;
    activeSubscriptions: number;
    trials: number;
    trialsEnding7d: number;
    mrr: number;
    arr: number;
  };
  byStatus: Record<string, number>;
  planDistribution: Array<{
    key: string;
    name: string;
    currency: string;
    subscribers: number;
    active: number;
    mrr: number;
  }>;
  attention: PlatformAttentionDto[];
  recentCompanies: Array<{
    id: string;
    name: string;
    slug: string;
    createdAt: string;
    members: number;
    planKey: string;
    planName: string | null;
    status: string;
    mrr: number;
  }>;
  plans: PlatformPlanDto[];
};

export type PlatformCompanyListDto = {
  rows: PlatformCompanyRowDto[];
  total: number;
  page: number;
  pageSize: number;
};

export type PlatformInvoiceDto = {
  id: string;
  number: string;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  amount: number;
  currency: string;
  status: string;
  method: string;
  date: string;
  paidOn: string | null;
  createdAt: string;
  planKey: string | null;
  planName: string | null;
  billingCycle: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  notes: string;
};

export type PlatformInvoiceListDto = {
  rows: PlatformInvoiceDto[];
  total: number;
  page: number;
  pageSize: number;
  summary: { collected: number; outstanding: number; currency: string };
};

export type PlatformCompanyDetailDto = {
  organization: {
    id: string;
    name: string;
    slug: string;
    legalName: string;
    supportEmail: string;
    phone: string;
    address: string;
    gstin: string;
    currency: string;
    timezone: string;
    createdAt: string;
    planStatus: string;
  };
  subscription: SubscriptionDto | null;
  plan: {
    key: string;
    name: string;
    priceMonthly: number;
    priceYearly: number;
    currency: string;
    features: string[];
    limits: Record<string, number>;
  } | null;
  usage: UsageMetricDto[];
  counts: {
    members: number;
    activeSeats: number;
    branches: number;
    bookings: number;
    records: number;
    lifetimeBilled: number;
  };
  members: Array<{
    id: string;
    userId: string;
    name: string;
    email: string;
    roleKey: string;
    branchId: string | null;
    branchName: string;
    active: boolean;
    lastLoginAt: string | null;
    twoFactor: boolean;
  }>;
  branches: Array<{ id: string; name: string; code: string | null; active: boolean }>;
  invoices: PlatformInvoiceDto[];
  activity: Array<{
    id: string;
    action: string;
    moduleId: string;
    label: string;
    actorName: string;
    createdAt: string;
  }>;
  modules: Array<{ moduleId: string; count: number }>;
};

/* ── New platform detail sub-resources ─────────────────────────────────── */

export type PlatformAuditLogDto = {
  id: string;
  action: string;
  moduleId: string | null;
  recordId: string | null;
  label: string;
  actorName: string;
  actorId: string | null;
  ip: string | null;
  createdAt: string;
};

export type PlatformAuditLogListDto = {
  rows: PlatformAuditLogDto[];
  total: number;
  page: number;
  pageSize: number;
  modules: Array<{ moduleId: string; count: number }>;
};

export type PlatformStorageDto = {
  totalBytes: number;
  totalFiles: number;
  totalMb: number;
  byModule: Array<{
    moduleId: string;
    files: number;
    bytes: number;
    mb: number;
  }>;
};

export type MemberDto = {
  id: string;
  userId?: string;
  name: string;
  email: string;
  phone?: string;
  roleKey: string;
  roleName?: string;
  branchId?: string | null;
  branch?: string | null;
  branchName?: string;
  managerId?: string | null;
  managerName?: string | null;
  createdAt?: string;
  active: boolean;
  lastLoginAt?: string | null;
  [key: string]: unknown;
};

export type RoleDto = {
  id: string;
  key: string;
  name: string;
  description: string;
  permissions: { modules: "*" | string[]; actions: "*" | string[] };
  isSystem: boolean;
  members: number;
};

export type RoleMatrixModule = {
  id: string;
  name: string;
  group: string;
};

export type RoleMatrixDto = {
  actions: string[];
  modules: RoleMatrixModule[];
  roles: RoleDto[];
  templates: Array<{
    key: string;
    name: string;
    permissions: { modules: "*" | string[]; actions: "*" | string[] };
  }>;
};

export type MemberHierarchyNode = {
  id: string;
  userId: string;
  name: string;
  email: string;
  roleKey: string;
  roleName: string;
  branch: string | null;
  active: boolean;
  avatarUrl: string | null;
  directReports: number;
  children: MemberHierarchyNode[];
};

export type MemberHierarchyResponse = {
  roots: MemberHierarchyNode[];
  total: number;
  orphans: Array<{ id: string; name: string; reason: string }>;
};

export type PaginatedQuery = {
  page?: number;
  pageSize?: number;
  search?: string;
  [key: string]: string | number | boolean | undefined;
};

/* ── Visa desk ────────────────────────────────────────────────────────── */

/** One document on a visa application's checklist. */
export type VisaChecklistItemDto = {
  id: string;
  label: string;
  required: boolean;
  status: "pending" | "received" | "verified" | "rejected";
  note: string;
  receivedAt: string | null;
  position: number;
};

/** The checklist view for a single visa application (`GET /visa/:id/checklist`). */
export type VisaChecklistResponse = {
  application: {
    id: string;
    reference: string;
    name: string;
    destination: string;
    status: string;
    date: string;
  };
  items: VisaChecklistItemDto[];
  summary: {
    total: number;
    verified: number;
    received: number;
    pending: number;
    requiredPending: number;
    ready: boolean;
  };
};

/** A row in the visa desk queue (`GET /visa/pending`). */
export type VisaPendingDto = {
  id: string;
  reference: string;
  name: string;
  destination: string;
  date: string;
  status: string;
  tracked: number;
  pending: number;
  missing: string[];
};

/* ── Hotel rate card ──────────────────────────────────────────────────── */

/** A contracted room rate (`GET /hotel-rates`). */
export type HotelRateDto = {
  id: string;
  hotelName: string;
  city: string;
  country: string;
  roomType: string;
  mealPlan: string;
  season: string;
  validFrom: string | null;
  validTo: string | null;
  costPrice: number;
  sellingPrice: number;
  currency: string;
  basis: string;
  cancellation: string;
  supplierName: string;
  supplierId?: string | null;
  mealSupplements?: Partial<Record<MealPlanCode, number>>;
  seasonFrom?: string;
  seasonTo?: string;
  occupancyPricing?: Record<string, number>;
  sourceMeta?: Record<string, unknown>;
  legacyExternalId?: string | null;
  notes: string;
  active: boolean;
  margin: number;
  marginPercent: number | null;
  createdAt: string;
  updatedAt: string;
};

export type HotelRateListDto = {
  items: HotelRateDto[];
  cities: string[];
  totals: { count: number; hotels: number; avgMarginPercent: number | null };
};

/**
 * A sell-side-only rate for the quotation composer
 * (`GET /hotel-rates/quote-options`). No `costPrice` / margin by design.
 */
export type RateCardOptionDto = {
  id: string;
  hotelName: string;
  city: string;
  country: string;
  roomType: string;
  mealPlan: string;
  season: string;
  validFrom: string | null;
  validTo: string | null;
  currency: string;
  basis: string;
  sellingPrice: number;
  cancellation: string;
  supplierName: string;
  supplierId?: string | null;
  seasonFrom?: string;
  seasonTo?: string;
  mealSupplements?: Partial<Record<MealPlanCode, number>>;
  effectiveMealPlan?: string;
  mealSupplementPerPersonPerNight?: number;
  effectiveSellingPrice?: number;
  validForStay?: boolean | null;
  validityStatus?: string;
  nights?: number;
  warnings?: string[];
  mealPlanError?: string | null;
};

/* ── Promotional flyers ───────────────────────────────────────────────── */

/** A pre-designed flyer layout the agency can pick. */
export type FlyerTemplateDto = {
  key: string;
  label: string;
  description: string;
};

/** The fields a flyer is built from. Every design shares the same set. */
export type FlyerInputDto = {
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

/** A rendered flyer filed in the workspace's attachment store. */
export type FlyerSavedDto = {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  moduleId: string | null;
  url: string;
  createdAt: string;
};

/** The honest outcome of sending a flyer on WhatsApp. */
export type FlyerShareResultDto = {
  status: "sent" | "queued" | "failed";
  to: string;
  attachmentId: string;
  error?: string;
};

/** A valid status transition edge returned by GET /transitions/rules/:moduleId. */
export type TransitionRule = {
  from: string;
  to: string;
  roles: string[];
  required: string[];
  createsTask: boolean;
  taskTitle?: string;
  taskDueDays?: number;
};

/** Result of checking whether a transition is allowed (POST /transitions/validate). */
export type TransitionCheck = {
  allowed: boolean;
  reason?: string;
  requiredFields: string[];
  suggestions: string[];
};

/** Result of applying a transition (POST /transitions/apply). */
export type TransitionApplyResult = {
  record: RecordDto;
  rule: TransitionRule;
};

/* ── Phase 1: normalized rate masters, supplier directory, quotes ─────── */

export type MealPlanCode = "EP" | "CP" | "MAP" | "AP";

export type SupplierLinkedCounts = {
  connections: number;
  hotelRates: number;
  activityRates: number;
  transportRates: number;
  hotelAllotments: number;
  payables: number;
};

/** Canonical supplier directory row (`GET /suppliers/directory`). */
export type SupplierDirectoryItemDto = {
  id: string;
  name: string;
  code: string;
  category: string;
  contactName: string;
  email: string;
  phone: string;
  gstin: string;
  city: string;
  country: string;
  currency: string;
  paymentTerms: string;
  status: string;
  notes: string;
  legacyRecordId: string | null;
  linked?: SupplierLinkedCounts;
  createdAt: string;
  updatedAt: string;
};

export type ActivityRateDto = {
  id: string;
  name: string;
  city: string;
  country: string;
  category: string;
  description: string;
  durationHours: number | null;
  basis: string;
  costPrice: number;
  sellingPrice: number;
  currency: string;
  minPax: number;
  guideIncluded: boolean;
  season: string;
  validFrom: string | null;
  validTo: string | null;
  cancellation: string;
  supplierId: string | null;
  notes: string;
  active: boolean;
  margin: number;
  marginPercent: number | null;
  legacyExternalId?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ActivityRateListDto = {
  items: ActivityRateDto[];
  cities: string[];
  totals: { count: number };
};

export type ActivityRateOptionDto = {
  id: string;
  name: string;
  city: string;
  country: string;
  category: string;
  description: string;
  durationHours: number | null;
  basis: string;
  sellingPrice: number;
  currency: string;
  minPax: number;
  guideIncluded: boolean;
  season: string;
  validFrom: string | null;
  validTo: string | null;
  cancellation: string;
  validForStay?: boolean | null;
  validityStatus?: string;
  warnings?: string[];
};

export type TransportRateDto = {
  id: string;
  supplierId: string | null;
  city: string;
  vehicleType: string;
  vehicleCode: string;
  capacity: number;
  ac: boolean;
  basis: string;
  costPrice: number;
  sellingPrice: number;
  minKmPerDay: number;
  driverAllowance: number;
  nightHalt: number;
  tollParking: number;
  currency: string;
  season: string;
  validFrom: string | null;
  validTo: string | null;
  active: boolean;
  notes: string;
  margin: number;
  marginPercent: number | null;
  legacyExternalId?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TransportRateListDto = {
  items: TransportRateDto[];
  cities: string[];
  totals: { count: number };
};

export type TransportRateOptionDto = {
  id: string;
  city: string;
  vehicleType: string;
  vehicleCode: string;
  capacity: number;
  ac: boolean;
  basis: string;
  sellingPrice: number;
  minKmPerDay: number;
  driverAllowance: number;
  nightHalt: number;
  tollParking: number;
  currency: string;
  season: string;
  validFrom: string | null;
  validTo: string | null;
  cancellation?: string;
  validForStay?: boolean | null;
  validityStatus?: string;
  warnings?: string[];
};

export type HotelAllotmentDto = {
  id: string;
  hotelName: string;
  city: string;
  roomType: string;
  mealPlan: string;
  supplierName: string;
  supplierId: string | null;
  hotelRateId: string | null;
  contractFrom: string;
  contractTo: string;
  totalRooms: number;
  usedRooms: number;
  availableRooms: number;
  occupancy: number;
  costPrice: number;
  sellingPrice: number;
  currency: string;
  releaseDays: number;
  status: string;
  notes: string;
  margin: number;
  updatedAt: string;
};

export type HotelAllotmentListDto = {
  items: HotelAllotmentDto[];
  cities: string[];
  totals: { rooms: number; held: number; free: number };
};

/** A line input for server pricing preview / quote options. */
export type QuoteLineInputDto = {
  kind?: "item" | "inclusion" | "exclusion";
  description?: string;
  quantity?: number;
  rate?: number;
  taxRate?: number;
  order?: number;
  productType?: string;
  sourceType?: string;
  sourceId?: string | null;
  supplierId?: string | null;
  hsn?: string;
  currency?: string;
  fxRate?: number;
  supplierNetCost?: number | null;
  markupType?: "NONE" | "PERCENT" | "FLAT" | "PER_PAX";
  markupValue?: number;
  discountPct?: number;
  cabin?: string;
  meta?: Record<string, unknown>;
  warnings?: string[];
};

export type QuotePricingTotalsDto = {
  supplierNet?: number;
  markup?: number;
  discount?: number;
  taxable: number;
  gst: number;
  cgst: number;
  sgst: number;
  igst: number;
  tcs: number;
  total: number;
};

export type QuotePricedLineDto = {
  kind: string;
  description: string;
  quantity: number;
  rate: number;
  taxRate: number;
  amount: number;
  productType: string;
  sourceType: string;
  sourceId: string | null;
  supplierId?: string | null;
  supplierNetCost?: number;
  markupType?: string;
  markupValue?: number;
  markupAmount?: number;
  discountPct?: number;
  taxableValue?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  tcsRate?: number;
  tcsAmount?: number;
  totalAmount?: number;
  meta?: Record<string, unknown>;
  warnings?: string[];
  legacy?: Record<string, unknown>;
};

export type QuotePricingPreviewDto = {
  lines: QuotePricedLineDto[];
  totals: QuotePricingTotalsDto;
  context: { currency?: string; scope?: string; taxMode?: string };
  includeCosts: boolean;
};

export type QuotationVersionDto = {
  id: string;
  recordId: string;
  version: number;
  label: string;
  total: number;
  currency: string;
  fxRate: number;
  baseTotal: number;
  isCurrent: boolean;
  createdById: string | null;
  createdByName: string;
  createdAt: string;
  snapshot?: Record<string, unknown>;
};

export type QuoteOptionDto = {
  id: string;
  recordId: string;
  name: string;
  description: string;
  sortOrder: number;
  currency: string;
  supplierNetTotal?: number;
  markupTotal?: number;
  taxableTotal: number;
  gstTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  tcsTotal: number;
  total: number;
  isRecommended: boolean;
  status: string;
  meta: Record<string, unknown>;
  lines: QuotePricedLineDto[];
  createdAt: string;
  updatedAt: string;
};

export type QuoteOptionCompareDto = {
  options: QuoteOptionDto[];
  cheapestOptionId: string | null;
  recommendedOptionId: string | null;
};

export type QuoteVersionDiffDto = {
  fromVersion: number;
  toVersion: number;
  header: Record<string, { from: unknown; to: unknown }>;
  extra: Record<string, { from: unknown; to: unknown }>;
  lineItems: {
    added: unknown[];
    removed: unknown[];
    changed: Array<{ index: number; description: string; fields: Record<string, { from: unknown; to: unknown }> }>;
  };
  totals: Record<string, { from: unknown; to: unknown; delta: number }>;
  options: {
    added: string[];
    removed: string[];
    changed: Array<{ name: string; fields: Record<string, { from: unknown; to: unknown }> }>;
  };
};

export type PublicQuoteRespondResultDto = {
  status: string;
  decision: "accept" | "decline" | "comment";
  optionId: string | null;
  optionName: string | null;
  comment: string;
  acceptedAt: string | null;
  quoteFxRate: number | null;
  baseCurrencyTotal: number | null;
  currency: string;
  total: number;
  idempotent: boolean;
};
