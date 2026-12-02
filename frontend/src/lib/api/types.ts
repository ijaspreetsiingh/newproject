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
  lastMessageAt: string;
  preview: string;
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
  }>;
  totals: { billed: number | string; currency: string };
  note: string;
};

export type MemberDto = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  roleKey: string;
  roleName?: string;
  branchId?: string | null;
  branchName?: string;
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
