/**
 * React Query bindings for the Traveldesk API.
 *
 * One hook per resource, with cache keys that make invalidation predictable.
 * Screens keep their own presentation state; this file is only the data edge.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "./client";
import { getDatasetVersion, setDatasetVersion } from "./client";
import type {
  AlertDto,
  AttendanceEntry,
  BillingInvoicesDto,
  BillingPlanDto,
  SubscriptionResponseDto,
  CalendarEvent,
  CallAnalyticsDto,
  CallLogDto,
  CallLogInput,
  ConversationDetail,
  ConversationSummary,
  DashboardCounters,
  DashboardOverview,
  FlyerInputDto,
  FlyerSavedDto,
  FlyerShareResultDto,
  FlyerTemplateDto,
  ActivityRateDto,
  ActivityRateListDto,
  ActivityRateOptionDto,
  HotelAllotmentDto,
  HotelAllotmentListDto,
  HotelRateDto,
  HotelRateListDto,
  PublicQuoteRespondResultDto,
  QuoteLineInputDto,
  QuoteOptionCompareDto,
  QuoteOptionDto,
  QuotePricingPreviewDto,
  QuotationVersionDto,
  QuoteVersionDiffDto,
  SupplierDirectoryItemDto,
  TransportRateDto,
  TransportRateListDto,
  TransportRateOptionDto,
  LeaveRequestDto,
  MeResponse,
  MemberDto,
  RoleDto,
  RoleMatrixDto,
  MemberHierarchyResponse,
  ModuleDef,
  ModuleFacets,
  ModuleStats,
  Paginated,
  PaginatedQuery,
  PlatformCompanyDetailDto,
  PlatformCompanyListDto,
  PlatformInvoiceDto,
  RateCardOptionDto,
  RecordDto,
  RecordInput,
  RecordQuery,
  TaskDto,
  TaskInput,
  TaskSummary,
  TimelineEventDto,
  TimelinePage,
  TransitionRule,
  TransitionApplyResult,
  TransitionCheck,
  RelationEdge,
  ReportResult,
  SearchResultDto,
  PlatformOverviewDto,
  PlatformPlanDto,
  PlatformInvoiceListDto,
  VisaChecklistItemDto,
  VisaChecklistResponse,
  VisaPendingDto,
} from "./types";

export const queryKeys = {
  me: ["me"] as const,
  modules: ["workspace", "modules"] as const,
  records: (moduleId: string, query?: Record<string, unknown>) =>
    ["workspace", moduleId, "records", query ?? {}] as const,
  allRecords: (modules?: string, perModule?: number) =>
    ["workspace", "all-records", modules ?? "all", perModule ?? 300] as const,
  companySummary: ["workspace", "company-summary"] as const,
  record: (moduleId: string, id: string) => ["workspace", moduleId, "record", id] as const,
  facets: (moduleId: string) => ["workspace", moduleId, "facets"] as const,
  stats: (moduleId: string, query?: Record<string, unknown>) =>
    ["workspace", moduleId, "stats", query ?? {}] as const,
  tasks: (query?: Record<string, unknown>) => ["tasks", query ?? {}] as const,
  taskSummary: ["tasks", "summary"] as const,
  dashboard: (query?: Record<string, unknown>) => ["dashboard", query ?? {}] as const,
  counters: ["dashboard", "counters"] as const,
  alerts: ["dashboard", "alerts"] as const,
  conversations: (query?: Record<string, unknown>) => ["conversations", query ?? {}] as const,
  conversation: (id: string) => ["conversations", id] as const,
  members: (query?: Record<string, unknown>) => ["members", query ?? {}] as const,
  attendance: (path: string, query?: Record<string, unknown>) =>
    ["attendance", path, query ?? {}] as const,
  leaves: (query?: Record<string, unknown>) => ["leaves", query ?? {}] as const,
  calendar: (query?: Record<string, unknown>) => ["calendar", query ?? {}] as const,
  report: (name: string, query?: Record<string, unknown>) =>
    ["reports", name, query ?? {}] as const,

  dialer: (path: string) => ["dialer", path] as const,
  tools: ["tools"] as const,
  notificationList: ["notifications"] as const,
  search: (q: string) => ["search", q] as const,
  campaigns: ["campaigns"] as const,
  botFlows: ["bot-flows"] as const,
  workflows: (query?: Record<string, unknown>) => ["workflows", query ?? {}] as const,
  workflowRuns: (query?: Record<string, unknown>) => ["workflow-runs", query ?? {}] as const,
  workflowRunsFor: (id: string) => ["workflows", id, "runs"] as const,
  tags: ["tags"] as const,
  billing: (path: string) => ["billing", path] as const,
  platform: (path: string, query?: Record<string, unknown>) =>
    ["platform", path, query ?? {}] as const,
};

const clean = <T extends Record<string, unknown>>(query?: T): Record<string, unknown> => {
  if (!query) return {};
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    out[key] = value;
  }
  return out;
};

/* ── Identity ─────────────────────────────────────────────────────────── */

export function useMe(): UseQueryResult<MeResponse> {
  return useQuery({ queryKey: queryKeys.me, queryFn: () => api.get<MeResponse>("/auth/me") });
}

export function useUpdateMyProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name?: string; phone?: string; avatarUrl?: string }) =>
      api.patch<MeResponse["user"]>("/auth/me", input),
    onSuccess: (user) => {
      qc.setQueryData<MeResponse>(queryKeys.me, (current) => current ? { ...current, user } : current);
      void qc.invalidateQueries({ queryKey: queryKeys.me });
    },
  });
}

export function useChangeMyPassword() {
  return useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) =>
      api.post<{ changed: boolean }>("/auth/change-password", input),
  });
}

/* ── Workspace records (leads, bookings, invoices, …) ─────────────────── */

export function useModules(): UseQueryResult<{ modules: ModuleDef[]; groups: unknown[] }> {
  return useQuery({
    queryKey: queryKeys.modules,
    queryFn: () => api.get<{ modules: ModuleDef[]; groups: unknown[] }>("/workspace/modules"),
    staleTime: 10 * 60_000,
  });
}

/* A whole module at once, for screens that total or join across records.
 *
 * The pages after the first are fetched in small batches rather than all at
 * once: a 50k-record module used to fire 250 simultaneous requests, which
 * saturates the browser connection pool and the API. The page cap is a guard
 * rail — when a module is larger than it, the screen says so instead of
 * silently presenting a partial total as the real one. */
const ALL_RECORDS_PAGE_SIZE = 200;
const ALL_RECORDS_MAX_PAGES = 40;
const ALL_RECORDS_CONCURRENCY = 4;

/* These queries refetch on window focus and after every mutation, so a
 * truncation warning is shown once per list per session, not on every refetch. */
const truncatedWarned = new Set<string>();

function warnTruncatedOnce(key: string, message: string) {
  if (truncatedWarned.has(key)) return;
  truncatedWarned.add(key);
  toast.warning(message);
}

const formatCount = (value: number) => value.toLocaleString("en-IN");

/**
 * Walks every page of a paginated endpoint, four requests at a time.
 *
 * Screens that total, group or export a list cannot do that from one page,
 * and a single wide fetch with `pageSize: 500` silently hid everything past
 * the ceiling. This loads the pages in batches and stops at
 * `ALL_RECORDS_MAX_PAGES`, so the caller can tell the user when a workspace is
 * larger than what it loaded instead of pretending the list is complete.
 */
async function fetchAllPages<T>(
  path: string,
  baseQuery: Record<string, unknown>,
  onTruncated?: (loaded: number, total: number) => void,
): Promise<Paginated<T>> {
  const first = await api.get<Paginated<T>>(path, { query: clean(baseQuery) });
  const totalPages = first.meta?.totalPages ?? 1;
  const pagesToLoad = Math.min(totalPages, ALL_RECORDS_MAX_PAGES);
  const rest: Paginated<T>[] = [];
  for (let start = 2; start <= pagesToLoad; start += ALL_RECORDS_CONCURRENCY) {
    const batch = await Promise.all(
      Array.from(
        { length: Math.min(ALL_RECORDS_CONCURRENCY, pagesToLoad - start + 1) },
        (_, i) =>
          api.get<Paginated<T>>(path, { query: clean({ ...baseQuery, page: start + i }) }),
      ),
    );
    rest.push(...batch);
  }
  const items = [first, ...rest].flatMap((p) => p.items ?? []);
  const total = Math.max(first.meta?.total ?? items.length, items.length);
  if (totalPages > pagesToLoad) onTruncated?.(items.length, total);
  return { items, meta: { ...first.meta, total, totalPages } };
}

export function useAllModuleRecords(
  moduleId: string,
  query?: RecordQuery,
  options: { enabled?: boolean } = {},
): UseQueryResult<Paginated<RecordDto>> {
  const baseQuery = { ...(query ?? {}), pageSize: ALL_RECORDS_PAGE_SIZE };
  return useQuery({
    queryKey: queryKeys.records(moduleId, { ...baseQuery, _all: true }),
    queryFn: () =>
      fetchAllPages<RecordDto>(`/workspace/${moduleId}/records`, baseQuery, (loaded, total) =>
        warnTruncatedOnce(
          moduleId,
          `Showing the first ${formatCount(loaded)} of ${formatCount(total)} ${moduleId} records. Use search or filters to narrow the set.`,
        ),
      ),
    enabled: (options.enabled ?? true) && Boolean(moduleId),
  });
}

export type CompanyContactSummaryDto = {
  id: string;
  reference: string;
  name: string;
  phone: string;
  email: string;
  designation: string;
  city: string;
  country: string;
  tags: string[];
  source: string;
  status: "Active" | "Inactive" | "Prospect";
  updatedAt: string;
  notes: string;
  amount: number;
  gstin: string;
};

export type AgingBucketDto = "Current" | "1-30" | "31-60" | "60+";

export type CompanyInvoiceSummaryDto = {
  id: string;
  invoiceNo: string;
  amount: number;
  dueDate: string;
  daysOverdue: number;
  bucket: AgingBucketDto;
};

export type CompanySummaryEntryDto = {
  contacts: number;
  openLeads: number;
  bookings: number;
  revenue: number;
  outstanding: number;
  contactList: CompanyContactSummaryDto[];
  invoices: CompanyInvoiceSummaryDto[];
};

export type CompanySummaryDto = {
  companies: Record<string, CompanySummaryEntryDto>;
  aging: Record<AgingBucketDto, number>;
};

/** Per-company totals and outstanding ageing, joined on the server. */
export function useCompanySummary(): UseQueryResult<CompanySummaryDto> {
  return useQuery({
    queryKey: queryKeys.companySummary,
    queryFn: () => api.get<CompanySummaryDto>("/workspace/company-summary"),
  });
}

export function useModuleRecords(
  moduleId: string,
  query?: RecordQuery,
  options: { enabled?: boolean } = {},
): UseQueryResult<Paginated<RecordDto>> {
  const cleaned = clean(query as Record<string, unknown> | undefined);
  const result = useQuery({
    queryKey: queryKeys.records(moduleId, cleaned),
    queryFn: () =>
      api.get<Paginated<RecordDto>>(`/workspace/${moduleId}/records`, { query: cleaned }),
    enabled: (options.enabled ?? true) && Boolean(moduleId),
  });
  warnIfTruncated(moduleId, result.data);
  return result;
}

/* Screens that load one wide page and filter client-side would otherwise
   silently hide everything past the page size. Warn once per module/session. */
function warnIfTruncated(moduleId: string, data: Paginated<RecordDto> | undefined) {
  if (!data) return;
  const { total, page, totalPages } = data.meta;
  if (totalPages > 1 && page === 1 && data.items.length < total) {
    warnTruncatedOnce(
      `page:${moduleId}`,
      `Showing ${data.items.length} of ${total} ${moduleId} records. Use search or filters to find the rest.`,
    );
  }
}

export function useAllRecords(modules?: string[], perModule = 500): UseQueryResult<Record<string, RecordDto[]>> {
  const joined = modules?.join(",");
  return useQuery({
    queryKey: queryKeys.allRecords(joined, perModule),
    queryFn: () =>
      api.get<Record<string, RecordDto[]>>("/workspace/all-records", {
        query: clean({ ...(joined ? { modules: joined } : {}), perModule }),
      }),
    staleTime: 60_000,
  });
}

export function useRecord(
  moduleId: string,
  id: string | undefined,
): UseQueryResult<RecordDto> {
  return useQuery({
    queryKey: queryKeys.record(moduleId, id ?? ""),
    queryFn: () => api.get<RecordDto>(`/workspace/${moduleId}/records/${id}`),
    enabled: Boolean(moduleId && id),
  });
}

export function useModuleFacets(moduleId: string): UseQueryResult<ModuleFacets> {
  return useQuery({
    queryKey: queryKeys.facets(moduleId),
    queryFn: () => api.get<ModuleFacets>(`/workspace/${moduleId}/facets`),
    enabled: Boolean(moduleId),
  });
}

export function useModuleStats(
  moduleId: string,
  query?: Record<string, unknown>,
): UseQueryResult<ModuleStats> {
  const cleaned = clean(query);
  return useQuery({
    queryKey: queryKeys.stats(moduleId, cleaned),
    queryFn: () => api.get<ModuleStats>(`/workspace/${moduleId}/stats`, { query: cleaned }),
    enabled: Boolean(moduleId),
  });
}

function useRecordInvalidation(moduleId: string) {
  const queryClient = useQueryClient();
  return () => {
    // A workspace record often feeds several screens (for example a booking
    // changes the calendar, dashboard, finance view and its linked itinerary).
    // Refresh the shared record cache after every write so those screens do
    // not keep showing a stale cross-module snapshot.
    void queryClient.invalidateQueries({ queryKey: ["workspace"] });
    void queryClient.invalidateQueries({ queryKey: ["workspace", "all-records"] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    void queryClient.invalidateQueries({ queryKey: ["calendar"] });
    void queryClient.invalidateQueries({ queryKey: ["reports"] });
    void queryClient.invalidateQueries({ queryKey: ["relations"] });
    void queryClient.invalidateQueries({ queryKey: ["timeline"] });
  };
}

export function useCreateRecord(moduleId: string): UseMutationResult<RecordDto, unknown, RecordInput> {
  const invalidate = useRecordInvalidation(moduleId);
  return useMutation({
    mutationFn: (input: RecordInput) => api.post<RecordDto>(`/workspace/${moduleId}/records`, input),
    onSuccess: invalidate,
  });
}

export function useUpdateRecord(
  moduleId: string,
): UseMutationResult<RecordDto, unknown, { id: string; input: Partial<RecordInput> }> {
  const invalidate = useRecordInvalidation(moduleId);
  return useMutation({
    mutationFn: ({ id, input }) =>
      api.patch<RecordDto>(`/workspace/${moduleId}/records/${id}`, input),
    onSuccess: invalidate,
  });
}

export function useDeleteRecord(moduleId: string): UseMutationResult<{ deleted: boolean }, unknown, string> {
  const invalidate = useRecordInvalidation(moduleId);
  return useMutation({
    mutationFn: (id: string) => api.delete<{ deleted: boolean }>(`/workspace/${moduleId}/records/${id}`),
    onSuccess: invalidate,
  });
}

export type BulkAction =
  | { action: "assign"; value: string; ids?: string[]; references?: string[] }
  | { action: "status"; value: string; ids?: string[]; references?: string[] }
  | { action: "delete"; ids?: string[]; references?: string[] };

export function useBulkRecordAction(moduleId: string): UseMutationResult<unknown, unknown, BulkAction> {
  const invalidate = useRecordInvalidation(moduleId);
  return useMutation({
    mutationFn: (payload: BulkAction) =>
      api.post(`/workspace/${moduleId}/records/bulk`, payload),
    onSuccess: invalidate,
  });
}

/* ── Record timeline, relations and call logs ─────────────────────────── */

export function useTimeline(recordId: string | undefined): UseQueryResult<TimelinePage> {
  return useQuery({
    queryKey: ["timeline", recordId ?? ""],
    queryFn: () => api.get<TimelinePage>(`/timeline/${recordId}`),
    enabled: Boolean(recordId),
  });
}

export function useAddTimelineEvent(): UseMutationResult<
  TimelineEventDto,
  unknown,
  { recordId: string; type: string; body?: string; meta?: Record<string, unknown> }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ recordId, ...payload }) =>
      api.post<TimelineEventDto>(`/timeline/${recordId}`, payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["timeline", variables.recordId] });
    },
  });
}

export function useRecordRelations(recordId: string | undefined): UseQueryResult<{ edges: RelationEdge[] }> {
  return useQuery({
    queryKey: ["relations", recordId ?? ""],
    queryFn: () => api.get<{ edges: RelationEdge[] }>(`/relations/${recordId}`),
    enabled: Boolean(recordId),
  });
}

export function useCallLogs(query?: Record<string, unknown>, options: { enabled?: boolean } = {}): UseQueryResult<CallLogDto[]> {
  const cleaned = clean(query);
  return useQuery({
    queryKey: ["comms", "calls", cleaned],
    queryFn: () => api.get<CallLogDto[]>("/comms", { query: cleaned }),
    enabled: options.enabled ?? true,
  });
}

export function useCallAnalytics(days = 90, options: { enabled?: boolean } = {}): UseQueryResult<CallAnalyticsDto> {
  return useQuery({
    queryKey: ["comms", "analytics", days],
    queryFn: () => api.get<CallAnalyticsDto>("/comms/analytics", { query: { days } }),
    enabled: options.enabled ?? true,
  });
}

export function useLogCall(): UseMutationResult<CallLogDto, unknown, CallLogInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CallLogInput) => api.post<CallLogDto>("/comms", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["comms"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useLogTaskCall(): UseMutationResult<
  { task: TaskDto; call: { id: string; outcome: string } },
  unknown,
  { taskId: string; outcome: string; notes?: string; durationMinutes?: number; nextDate?: string }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, ...input }) =>
      api.post(`/tasks/${encodeURIComponent(taskId)}/call-outcome`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["comms"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
      void queryClient.invalidateQueries({ queryKey: ["timeline"] });
    },
  });
}

/* ── Tasks (follow-ups and to-dos) ────────────────────────────────────── */

export function useTasks(query?: Record<string, unknown>): UseQueryResult<Paginated<TaskDto>> {
  const cleaned = clean(query);
  return useQuery({
    queryKey: queryKeys.tasks(cleaned),
    queryFn: () => api.get<Paginated<TaskDto>>("/tasks", { query: cleaned }),
  });
}

/**
 * Every task, not the first page.
 *
 * The tasks and follow-ups screens count what is overdue, group by owner and
 * export the list, so a 500-row ceiling made those numbers wrong in a busy
 * workspace. Truncation is reported once per query, like the record lists.
 */
export function useAllTasks(
  query?: Record<string, unknown>,
  options: { enabled?: boolean } = {},
): UseQueryResult<Paginated<TaskDto>> {
  const baseQuery = { ...(query ?? {}), pageSize: ALL_RECORDS_PAGE_SIZE };
  const warningKey = `tasks:${JSON.stringify(query ?? {})}`;
  return useQuery({
    queryKey: queryKeys.tasks({ ...baseQuery, _all: true }),
    queryFn: () =>
      fetchAllPages<TaskDto>("/tasks", baseQuery, (loaded, total) =>
        warnTruncatedOnce(
          warningKey,
          `Showing the first ${formatCount(loaded)} of ${formatCount(total)} tasks. Use a filter to narrow the set.`,
        ),
      ),
    enabled: options.enabled ?? true,
  });
}

export function useTaskSummary(): UseQueryResult<TaskSummary> {
  return useQuery({
    queryKey: queryKeys.taskSummary,
    queryFn: () => api.get<TaskSummary>("/tasks/summary"),
  });
}

export function useCreateTask(): UseMutationResult<TaskDto, unknown, TaskInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TaskInput) => api.post<TaskDto>("/tasks", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["calendar"] });
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}

export function useUpdateTask(): UseMutationResult<TaskDto, unknown, { id: string; input: Partial<TaskInput> }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => api.patch<TaskDto>(`/tasks/${id}`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["calendar"] });
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}

export function useToggleTask(): UseMutationResult<TaskDto, unknown, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.patch<TaskDto>(`/tasks/${id}/toggle`, {}),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["calendar"] });
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}

export function useDeleteTask(): UseMutationResult<unknown, unknown, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/tasks/${id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

/* ── Transitions (workflow state machine) ──────────────────────────────── */

export function useTransitionRules(
  moduleId: string,
  currentStatus: string,
  options: { enabled?: boolean } = {},
): UseQueryResult<TransitionRule[]> {
  return useQuery({
    queryKey: ["transitions", "rules", moduleId, currentStatus],
    queryFn: async () => {
      const result = await api.get<TransitionRule[] | { transitions?: TransitionRule[] }>(
        `/transitions/rules/${moduleId}`,
        { query: { currentStatus } },
      );
      return Array.isArray(result) ? result : (result?.transitions ?? []);
    },
    enabled: options.enabled ?? Boolean(moduleId && currentStatus),
  });
}

/** Apply a status transition to a record via POST /transitions/apply. */
export function useTransitionApply(): UseMutationResult<
  TransitionApplyResult,
  unknown,
  { moduleId: string; recordId: string; toStatus: string; notes?: string }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ moduleId, recordId, toStatus, notes }) =>
      api.post<TransitionApplyResult>("/transitions/apply", {
        moduleId,
        recordId,
        toStatus,
        notes,
      }),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["records"] });
      void queryClient.invalidateQueries({
        queryKey: ["records", variables.moduleId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["transitions", "rules", variables.moduleId, variables.toStatus],
      });
    },
  });
}

/** Combined hook: valid transitions + apply, with loading/error state. */
export function useTransition(moduleId: string, currentStatus: string) {
  const rulesQuery = useTransitionRules(moduleId, currentStatus);
  const applyMutation = useTransitionApply();

  const validToStatuses = rulesQuery.data?.map((r) => r.to) ?? [];
  const isLoading = rulesQuery.isLoading || applyMutation.isPending;

  const canTransitionTo = (toStatus: string): boolean =>
    validToStatuses.includes(toStatus);

  const apply = async (
    recordId: string,
    toStatus: string,
    notes?: string,
  ): Promise<TransitionApplyResult> => {
    if (!canTransitionTo(toStatus)) {
      throw new Error(`Cannot transition from "${currentStatus}" to "${toStatus}"`);
    }
    return applyMutation.mutateAsync({ moduleId, recordId, toStatus, ...(notes ? { notes } : {}) });
  };

  return {
    rules: rulesQuery.data ?? [],
    validToStatuses,
    canTransitionTo,
    apply,
    isLoading,
    isPending: applyMutation.isPending,
    error: applyMutation.error,
    reset: applyMutation.reset,
  };
}

/* ── Dashboard ────────────────────────────────────────────────────────── */

export function useDashboard(query?: Record<string, unknown>): UseQueryResult<DashboardOverview> {
  const cleaned = clean(query);
  return useQuery({
    queryKey: queryKeys.dashboard(cleaned),
    queryFn: () => api.get<DashboardOverview>("/dashboard/overview", { query: cleaned }),
  });
}

export function useDashboardCounters(): UseQueryResult<DashboardCounters> {
  return useQuery({
    queryKey: queryKeys.counters,
    queryFn: () => api.get<DashboardCounters>("/dashboard/counters"),
    refetchInterval: 60_000,
  });
}

export function useDashboardAlerts(): UseQueryResult<AlertDto[]> {
  return useQuery({
    queryKey: queryKeys.alerts,
    queryFn: () => api.get<AlertDto[]>("/dashboard/alerts"),
    refetchInterval: 60_000,
  });
}

/* ── Notifications ────────────────────────────────────────────────────── */

export function useNotifications(): UseQueryResult<{ items: AlertDto[]; derived?: AlertDto[]; unread?: number }> {
  return useQuery({
    queryKey: queryKeys.notificationList,
    queryFn: () => api.get<{ items: AlertDto[]; derived?: AlertDto[]; unread?: number }>("/notifications"),
    refetchInterval: 60_000,
  });
}

export function useMarkNotificationRead(): UseMutationResult<unknown, unknown, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`/notifications/${id}/read`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notificationList }),
  });
}

export function useMarkAllNotificationsRead(): UseMutationResult<unknown, unknown, void> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post("/notifications/read-all", {}),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notificationList });
      void queryClient.invalidateQueries({ queryKey: queryKeys.alerts });
    },
  });
}

/* ── Inbox / WhatsApp ─────────────────────────────────────────────────── */

export function useConversations(query?: Record<string, unknown>): UseQueryResult<Paginated<ConversationSummary>> {
  const cleaned = clean(query);
  return useQuery({
    queryKey: queryKeys.conversations(cleaned),
    queryFn: () => api.get<Paginated<ConversationSummary>>("/conversations", { query: cleaned }),
  });
}

export function useCreateConversation(): UseMutationResult<
  ConversationSummary,
  unknown,
  {
    channel: string;
    contactName: string;
    contactEmail?: string;
    contactPhone?: string;
    subject?: string;
    recordId?: string;
    assignedTo?: string;
  }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post<ConversationSummary>("/conversations", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useConversation(id: string | undefined): UseQueryResult<ConversationDetail> {
  return useQuery({
    queryKey: queryKeys.conversation(id ?? ""),
    queryFn: () => api.get<ConversationDetail>(`/conversations/${id}`),
    enabled: Boolean(id),
  });
}

export type ConversationNoteDto = {
  id: string;
  body: string;
  sentBy: string;
  createdAt: string;
};

export function useConversationNotes(id: string | undefined): UseQueryResult<ConversationNoteDto[]> {
  return useQuery({
    queryKey: ["conversations", id ?? "", "notes"],
    queryFn: () => api.get<ConversationNoteDto[]>(`/conversations/${id}/notes`),
    enabled: Boolean(id),
  });
}

export function useAddConversationNote(): UseMutationResult<
  ConversationNoteDto,
  unknown,
  { conversationId: string; body: string }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, body }) =>
      api.post<ConversationNoteDto>(`/conversations/${conversationId}/notes`, { body }),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ["conversations", variables.conversationId, "notes"],
      });
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.conversation(variables.conversationId),
      });
    },
  });
}

export function useSendMessage(): UseMutationResult<
  unknown,
  unknown,
  { conversationId: string; body: string; channel?: string; direction?: "in" | "out" }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, ...payload }) =>
      api.post(`/conversations/${conversationId}/messages`, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations"] }),
  });
}

export function useUpdateConversation(): UseMutationResult<ConversationSummary, unknown, { id: string; input: { status?: string; assignedTo?: string | null; recordId?: string | null } }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => api.patch<ConversationSummary>(`/conversations/${id}`, input),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.conversation(variables.id) });
    },
  });
}

export type MessageTemplateDto = {
  id: string; channel: string; name: string; body: string; status: string; category: string;
  language: string; headerText: string; footerText: string; buttons?: string | unknown[]; variables?: string | string[]; createdAt?: string;
};

export function useMessageTemplates(channel = "WhatsApp"): UseQueryResult<MessageTemplateDto[]> {
  return useQuery({
    queryKey: ["conversations", "templates", channel],
    queryFn: () => api.get<MessageTemplateDto[]>("/conversations/templates/list", { query: { channel } }),
  });
}

export function useCreateMessageTemplate(): UseMutationResult<MessageTemplateDto, unknown, Partial<MessageTemplateDto> & { name: string; body: string }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post<MessageTemplateDto>("/conversations/templates", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations", "templates"] }),
  });
}

export function useUpdateMessageTemplate(): UseMutationResult<MessageTemplateDto, unknown, { id: string; input: Partial<MessageTemplateDto> }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => api.patch<MessageTemplateDto>(`/conversations/templates/${id}`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations", "templates"] }),
  });
}

export function useDeleteMessageTemplate(): UseMutationResult<unknown, unknown, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.delete(`/conversations/templates/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations", "templates"] }),
  });
}

/* ── People / attendance / leaves ─────────────────────────────────────── */

export function useMembers(query?: Record<string, unknown>): UseQueryResult<MemberDto[]> {
  const cleaned = clean(query);
  return useQuery({
    queryKey: queryKeys.members(cleaned),
    queryFn: () => api.get<MemberDto[]>("/members", { query: cleaned }),
    staleTime: 5 * 60_000,
  });
}

export function useInviteMember(): UseMutationResult<
  { id: string; temporaryPassword: string | null; newUser: boolean },
  unknown,
  {
    name: string;
    email: string;
    phone?: string;
    roleKey: string;
    branchId?: string;
    managerId?: string;
    password?: string;
  }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post<{ id: string; temporaryPassword: string | null; newUser: boolean }>("/members", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["members"] }),
  });
}

export function useRemoveMember(): UseMutationResult<
  { removed: boolean; handover?: { records: number; tasks: number; to: string | null } },
  unknown,
  string
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.delete<{ removed: boolean; handover?: { records: number; tasks: number; to: string | null } }>(`/members/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["members"] }),
  });
}

export function useUpdateMember(): UseMutationResult<
  unknown,
  unknown,
  { id: string; input: { name?: string; phone?: string; roleKey?: string; branchId?: string | null; active?: boolean; managerId?: string | null; reassignTo?: string } }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => api.patch(`/members/${id}`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["members"] }),
  });
}

export function useRoles(): UseQueryResult<RoleDto[]> {
  return useQuery({
    queryKey: ["roles"],
    queryFn: () => api.get<RoleDto[]>("/roles"),
    staleTime: 5 * 60_000,
  });
}

/** Real backend module catalogue + actions + roles, used by permission editors. */
export function useRoleMatrix(): UseQueryResult<RoleMatrixDto> {
  return useQuery({
    queryKey: ["roles", "matrix"],
    queryFn: () => api.get<RoleMatrixDto>("/roles/matrix"),
    staleTime: 5 * 60_000,
  });
}

export function useMemberHierarchy(): UseQueryResult<MemberHierarchyResponse> {
  return useQuery({
    queryKey: ["members", "org-chart"],
    queryFn: () => api.get<MemberHierarchyResponse>("/members/org-chart"),
  });
}

export function useAttendance(
  path: "me" | "team" | "summary" | "month",
  query?: Record<string, unknown>,
): UseQueryResult<unknown> {
  const cleaned = clean(query);
  return useQuery({
    queryKey: queryKeys.attendance(path, cleaned),
    queryFn: () => api.get(`/attendance/${path}`, { query: cleaned }),
  });
}

export function useLeaves(query?: Record<string, unknown>): UseQueryResult<Paginated<LeaveRequestDto>> {
  const cleaned = clean(query);
  return useQuery({
    queryKey: queryKeys.leaves(cleaned),
    queryFn: () => api.get<Paginated<LeaveRequestDto>>("/leaves", { query: cleaned }),
  });
}

export function useLeaveDecision(): UseMutationResult<unknown, unknown, { id: string; status: "Approved" | "Rejected"; note?: string }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }) => api.patch(`/leaves/${id}/decision`, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["leaves"] }),
  });
}

export function useCreateLeave(): UseMutationResult<LeaveRequestDto, unknown, { type: string; fromDate: string; toDate: string; reason?: string; membershipId?: string }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post<LeaveRequestDto>("/leaves", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["leaves"] });
      void queryClient.invalidateQueries({ queryKey: ["attendance"] });
      void queryClient.invalidateQueries({ queryKey: ["calendar"] });
    },
  });
}

export type CalendarEventsResponse = {
  from: string;
  to: string;
  modules: string[];
  counts: Record<string, number>;
  events: CalendarEvent[];
};

export function useCalendarEvents(query?: Record<string, unknown>): UseQueryResult<CalendarEventsResponse> {
  const cleaned = clean(query);
  return useQuery({
    queryKey: queryKeys.calendar(cleaned),
    queryFn: () => api.get<CalendarEventsResponse>("/calendar/events", { query: cleaned }),
  });
}

export type CustomCalendarEventInput = {
  title: string;
  date: string;
  time?: string | null;
  endTime?: string | null;
  endDate?: string | null;
  description?: string;
  scope?: "personal" | "team" | "branch" | "organization";
  color?: string;
};

/** Personal / team events stored in the `CalendarEvent` table. */
export function useCreateCalendarEvent(): UseMutationResult<
  unknown,
  unknown,
  CustomCalendarEventInput
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post("/calendar/custom", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["calendar"] });
    },
  });
}

export function useUpdateCalendarEvent(): UseMutationResult<
  unknown,
  unknown,
  { id: string; input: Partial<CustomCalendarEventInput> }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => api.patch(`/calendar/custom/${encodeURIComponent(id)}`, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["calendar"] });
    },
  });
}

export function useDeleteCalendarEvent(): UseMutationResult<unknown, unknown, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.delete(`/calendar/custom/${encodeURIComponent(id)}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["calendar"] });
    },
  });
}

export type TodayAgendaResponse = {
  date: string;
  tasks: Array<{ id: string; title: string; time: string | null; owner: string; priority: string; type: string; relatedModule: string | null; relatedRecordId: string | null }>;
  meetings: Array<{ id: string; reference: string; title: string; time: string | null; status: string; owner: string; destination: string }>;
  onLeave: Array<{ id: string; name: string; type: string; until: string }>;
};

export function useTodayAgenda(): UseQueryResult<TodayAgendaResponse> {
  return useQuery({
    queryKey: queryKeys.calendar({ today: true }),
    queryFn: () => api.get<TodayAgendaResponse>("/calendar/today"),
  });
}

/* ── Campaigns, bot flows and dialer ─────────────────────────────────── */

export type CampaignDto = {
  id: string; name: string; channel: "email" | "whatsapp" | "sms"; subject: string; body: string;
  audienceModule: string; statuses: string[]; recordIds: string[]; fallbackSms?: boolean; templateName?: string; status: string; total: number; sent: number;
  failed: number; skipped: number; opens: number; clicks: number; lastSentAt: string | null; scheduledFor: string | null;
  createdAt: string; updatedAt: string;
};
export type CampaignInput = Pick<CampaignDto, "name" | "channel" | "body" | "audienceModule" | "statuses"> &
  Partial<Pick<CampaignDto, "subject" | "scheduledFor" | "recordIds" | "fallbackSms" | "templateName">>;

export function useCampaigns(): UseQueryResult<CampaignDto[]> {
  return useQuery({
    queryKey: queryKeys.campaigns,
    queryFn: () => api.get<CampaignDto[]>("/campaigns"),
    refetchInterval: (query) =>
      query.state.data?.some((campaign) => campaign.status === "sending" || campaign.status === "queued")
        ? 3_000
        : false,
  });
}
export type WhatsAppAnalytics = { usedToday: number; limit: number | null; remaining: number | null; campaigns: Record<string, { delivered: number; read: number; replied: number; failed: number }> };
export function useWhatsAppAnalytics(): UseQueryResult<WhatsAppAnalytics> {
  return useQuery({ queryKey: ["campaigns", "whatsapp-analytics"], queryFn: () => api.get<WhatsAppAnalytics>("/campaigns/whatsapp/analytics"), refetchInterval: 60_000 });
}
export function useCreateCampaign(): UseMutationResult<CampaignDto, unknown, CampaignInput> {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (input) => api.post<CampaignDto>("/campaigns", input), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.campaigns }) });
}
export function useUpdateCampaign(): UseMutationResult<CampaignDto, unknown, { id: string; input: Partial<CampaignInput> }> {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, input }) => api.patch<CampaignDto>(`/campaigns/${id}`, input), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.campaigns }) });
}
export function useDeleteCampaign(): UseMutationResult<unknown, unknown, string> {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id) => api.delete(`/campaigns/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.campaigns }) });
}
export function useCampaignAudience(id: string | undefined): UseQueryResult<unknown> {
  return useQuery({ queryKey: ["campaigns", id, "audience"], queryFn: () => api.get(`/campaigns/${id}/audience`), enabled: Boolean(id) });
}
export function useSendCampaign(): UseMutationResult<unknown, unknown, string> {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id) => api.post(`/campaigns/${id}/send`, {}), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.campaigns }) });
}

export type BotFlowStepDto = {
  id: string;
  type: string;
  text?: string;
  options?: Array<string | { label: string; value?: string; description?: string }>;
  branches?: Record<string, string>;
  next?: string | null;
  delaySeconds?: number;
  tag?: string;
  field?: string;
  validation?: string;
  meta?: Record<string, unknown>;
};
export type BotFlowDto = { id: string; name: string; description?: string; channel: string; trigger: string; triggers: string[]; graph?: unknown; steps: BotFlowStepDto[]; isActive: boolean; runs: number; replies?: number; replyRate?: number; createdAt: string; updatedAt: string };
export function useBotFlows(): UseQueryResult<BotFlowDto[]> {
  return useQuery({
    queryKey: queryKeys.botFlows,
    queryFn: () => api.get<BotFlowDto[]>("/bot-flows"),
    // Run counters and reply metrics change as customers chat, so the builder
    // stays honest without a manual refresh.
    refetchInterval: 30_000,
  });
}
export function useCreateBotFlow(): UseMutationResult<BotFlowDto, unknown, Partial<BotFlowDto> & { name: string }> {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (input) => api.post<BotFlowDto>("/bot-flows", input), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.botFlows }) });
}
export function useUpdateBotFlow(): UseMutationResult<BotFlowDto, unknown, { id: string; input: Partial<BotFlowDto> }> {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, input }) => api.patch<BotFlowDto>(`/bot-flows/${id}`, input), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.botFlows }) });
}
export function useToggleBotFlow(): UseMutationResult<BotFlowDto, unknown, string> {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id) => api.post<BotFlowDto>(`/bot-flows/${id}/toggle`, {}), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.botFlows }) });
}
export function useDeleteBotFlow(): UseMutationResult<unknown, unknown, string> {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id) => api.delete(`/bot-flows/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.botFlows }) });
}

export type TagDto = { id: string; name: string; type: "Lead" | "Contact" | "Company" | "Package" | "General"; color: string; status: "Active" | "Inactive"; created: string; count: number };
export function useTags(): UseQueryResult<TagDto[]> {
  return useQuery({ queryKey: queryKeys.tags, queryFn: () => api.get<TagDto[]>("/tags") });
}
export function useCreateTag(): UseMutationResult<TagDto, unknown, Pick<TagDto, "name" | "type" | "color" | "status">> {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (input) => api.post<TagDto>("/tags", input), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.tags }) });
}
export function useUpdateTag(): UseMutationResult<TagDto, unknown, { id: string; input: Partial<Pick<TagDto, "name" | "type" | "color" | "status">> }> {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, input }) => api.patch<TagDto>(`/tags/${id}`, input), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.tags }) });
}
export function useDeleteTag(): UseMutationResult<unknown, unknown, string> {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id) => api.delete(`/tags/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.tags }) });
}

export type DialerCampaignDto = { id: string; name: string; sourceModule: string; filter: Record<string, unknown>; status: "Draft" | "Running" | "Paused" | "Completed"; total: number; done: number; connected: number; pending: number; progressPercent: number; assignedTo: string; by: string; startedAt: string | null; completedAt: string | null; createdAt: string };
export function useDialerCampaigns(): UseQueryResult<Paginated<DialerCampaignDto>> {
  return useQuery({ queryKey: queryKeys.dialer("campaigns"), queryFn: () => api.get<Paginated<DialerCampaignDto>>("/dialer", { query: { pageSize: 200 } }) });
}
export function useCreateDialerCampaign(): UseMutationResult<DialerCampaignDto, unknown, { name: string; sourceModule: string; filter?: Record<string, unknown>; assignedTo?: string; limit?: number }> {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (input) => api.post<DialerCampaignDto>("/dialer", input), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.dialer("campaigns") }) });
}
export function useUpdateDialerCampaign(): UseMutationResult<DialerCampaignDto, unknown, { id: string; input: { name?: string; assignedTo?: string; status?: DialerCampaignDto["status"] } }> {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, input }) => api.patch<DialerCampaignDto>(`/dialer/${id}`, input), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.dialer("campaigns") }) });
}
export type DialerContactDto = { id: string; recordId: string | null; name: string; phone: string; destination: string; status: string; attempts: number; outcome: string; notes: string; assignedTo: string; order: number; lastCalledAt: string | null };
export type DialerLiveDto = { campaign: DialerCampaignDto; counts: Record<string, number>; agents: Array<{ agent: string; total: number; done: number; connected: number }>; recent: DialerContactDto[] };
export function useDialerLive(id: string | undefined): UseQueryResult<DialerLiveDto> {
  return useQuery({ queryKey: queryKeys.dialer(`live:${id ?? ""}`), queryFn: () => api.get<DialerLiveDto>(`/dialer/${id}/live`), enabled: Boolean(id), refetchInterval: 10_000 });
}
export type DialerCampaignDetailDto = DialerCampaignDto & { counts: Record<string, number>; contacts: DialerContactDto[] };
export function useDialerCampaign(id: string | undefined): UseQueryResult<DialerCampaignDetailDto> {
  return useQuery({ queryKey: queryKeys.dialer(`detail:${id ?? ""}`), queryFn: () => api.get<DialerCampaignDetailDto>(`/dialer/${id}`), enabled: Boolean(id) });
}
export function useDeleteDialerCampaign(): UseMutationResult<{ deleted: boolean }, unknown, string> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.delete<{ deleted: boolean }>(`/dialer/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["dialer"] }),
  });
}
export function useSaveDialerOutcome(): UseMutationResult<
  { contact: DialerContactDto },
  unknown,
  { campaignId: string; contactId: string; status: string; outcome?: string; notes?: string; durationMinutes?: number }
> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ campaignId, contactId, ...input }) =>
      api.post<{ contact: DialerContactDto }>(`/dialer/${campaignId}/contacts/${contactId}/outcome`, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["dialer"] });
      void qc.invalidateQueries({ queryKey: ["timeline"] });
      void qc.invalidateQueries({ queryKey: ["comms"] });
      void qc.invalidateQueries({ queryKey: ["leads"] });
    },
  });
}

/* ── Organisation-scoped datasets (deadlines, vouchers, inventory, …) ──── */

const datasetWrites = new Map<string, Promise<unknown>>();
const demoSeedDataEnabled = import.meta.env["VITE_DEMO_SEED_DATA"] === "true";

/** Keep the designed sample fixtures in source, but never inject them into a real company's database by default. */
function emptyDataset<T>(value: T): T {
  if (Array.isArray(value)) return [] as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, emptyDataset(child)]),
    ) as T;
  }
  if (typeof value === "string") return "" as T;
  if (typeof value === "number") return 0 as T;
  if (typeof value === "boolean") return false as T;
  return value;
}

/** Serialises whole-collection writes so rapid edits cannot arrive out of order. */
function persistDataset(key: string, task: () => Promise<unknown>): Promise<unknown> {
  const previous = datasetWrites.get(key) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(task);
  datasetWrites.set(key, next);
  void next.finally(() => {
    if (datasetWrites.get(key) === next) datasetWrites.delete(key);
  });
  return next;
}

export type PersistentValueMeta = {
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
};

/**
 * A `useState`-shaped binding backed by the API.
 *
 * The first read of a collection that the organisation has never written
 * returns `null`. Demo fixtures are uploaded only when VITE_DEMO_SEED_DATA=true;
 * production workspaces start with empty persisted collections and never get
 * sample leads, staff, bank details or messages mixed into customer data.
 * Functional updates behave like React state, so existing screens keep their
 * current layout and handlers.
 */
export function usePersistentValue<T>(
  path: string,
  name: string,
  seed: T,
): readonly [T, (update: T | ((previous: T) => T)) => void, PersistentValueMeta] {
  const queryClient = useQueryClient();
  const queryKey = ["dataset", path, name] as const;
  const query = useQuery({
    queryKey,
    queryFn: () => api.get<T | null>(`${path}/${name}`),
    staleTime: Infinity,
    retry: false,
  });

  const initialValue = demoSeedDataEnabled ? seed : emptyDataset(seed);
  const [value, setLocal] = useState<T>(initialValue);
  const valueRef = useRef<T>(value);
  valueRef.current = value;
  const seeded = useRef(false);
  const touched = useRef(false);
  const versionRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (query.isLoading || query.isError || query.data === undefined) return;
    const v = getDatasetVersion(`${path}/${name}`);
    if (v !== undefined) versionRef.current = v;
    if (query.data === null) {
      if (seeded.current) return;
      seeded.current = true;
      const initial = touched.current
        ? valueRef.current
        : demoSeedDataEnabled
          ? seed
          : emptyDataset(seed);
      setLocal(initial);
      valueRef.current = initial;
      if (!demoSeedDataEnabled && !touched.current) {
        queryClient.setQueryData(queryKey, initial);
        return;
      }
      void persistDataset(`${path}/${name}`, () =>
        api.put(`${path}/${name}`, { value: initial }),
      )
        .then(() => {
          const v = getDatasetVersion(`${path}/${name}`);
          if (v !== undefined) versionRef.current = v;
          queryClient.setQueryData(["dataset", path, name], initial);
        })
        .catch(() => undefined);
    } else {
      if (touched.current) return;
      setLocal(query.data);
      valueRef.current = query.data;
    }
  }, [path, name, seed, query.data, query.isLoading, query.isError, queryClient]);

  const setValue = useCallback(
    (update: T | ((previous: T) => T)) => {
      const previous = valueRef.current;
      const next =
        typeof update === "function" ? (update as (value: T) => T)(previous) : update;
      touched.current = true;
      valueRef.current = next;
      setLocal(next);
      // Update the shared cache right away so another tab that opens this
      // collection immediately (for example Room Rates after adding a room
      // category) already sees the new row instead of stale data.
      queryClient.setQueryData(queryKey, next);
      void persistDataset(`${path}/${name}`, () =>
        api.put(`${path}/${name}`, { value: next }),
      )
        .then(() => {
          const v = getDatasetVersion(`${path}/${name}`);
          if (v !== undefined) versionRef.current = v;
          if (valueRef.current === next) {
            queryClient.setQueryData(["dataset", path, name], next);
          }
          void queryClient.invalidateQueries({ queryKey: ["calendar"] });
          void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
          void queryClient.invalidateQueries({ queryKey: ["reports"] });
        })
        .catch((error) => {
          const status = (error as { status?: number })?.status;
          if (status === 409) {
            // Someone else saved first. Do not overwrite theirs, and do not
            // silently throw away what this user just typed — keep the draft
            // and let them load the newer copy when they choose to.
            toast.error("Someone else saved this data first, so your change was not saved.", {
              description: "Reload the latest version to see their change, then re-apply yours.",
              action: {
                label: "Reload",
                onClick: () => {
                  void query.refetch().then((result) => {
                    if (result.data != null) {
                      valueRef.current = result.data as T;
                      setLocal(result.data as T);
                      touched.current = false;
                    }
                  });
                },
              },
            });
            return;
          }
          toast.error("Could not save these changes. They are not stored on the server.");
          void query.refetch().then((result) => {
            if (result.data != null) {
              valueRef.current = result.data as T;
              setLocal(result.data as T);
              touched.current = false;
            }
          });
        });
    },
    [path, name, queryClient, query],
  );

  return [
    value,
    setValue,
    {
      isLoading: query.isLoading,
      isError: query.isError,
      refetch: () => {
        void query.refetch();
      },
    },
  ] as const;
}

export type MailboxSendInput = { to: string; subject: string; body: string; template?: string };

export function useMailboxSend(): UseMutationResult<
  { status: string; id: string; to: string; subject: string },
  unknown,
  MailboxSendInput
> {
  return useMutation({
    mutationFn: (input) => api.post("/mailbox/send", input),
  });
}

export function useMailboxTest(): UseMutationResult<{ status: string; id: string }, unknown, void> {
  return useMutation({ mutationFn: () => api.post("/mailbox/test", {}) });
}

export type StaffPasswordReset = {
  id: string;
  email: string;
  temporaryPassword: string;
  sessionsRevoked: boolean;
};

export function useStaffResetPassword(): UseMutationResult<StaffPasswordReset, unknown, string> {
  return useMutation({
    mutationFn: (id: string) => api.post(`/members/${id}/reset-password`, {}),
  });
}

/* ── Workflows (visual automation canvas) ─────────────────────────────── */

export type WorkflowDto = {
  id: string;
  name: string;
  moduleId: string;
  trigger: string;
  condition: string;
  action: string;
  graph: string;
  status: string;
  runCount: number;
  lastRunAt: string | null;
  createdAt: string;
};

export type WorkflowRunDto = {
  id: string;
  workflow: string;
  workflowId: string;
  status: string;
  trigger: string;
  log: string;
  attempts: number;
  nextAttemptAt: string | null;
  scheduledFor: string | null;
  deadLetteredAt: string | null;
  startedAt: string;
  finishedAt: string | null;
};

export type WorkflowInput = {
  name: string;
  moduleId?: string;
  trigger: string;
  condition?: string;
  action: string;
  graph?: string;
  status?: "Active" | "Paused";
};

export function useWorkflows(query?: Record<string, unknown>): UseQueryResult<WorkflowDto[]> {
  const cleaned = clean(query);
  return useQuery({
    queryKey: queryKeys.workflows(cleaned),
    queryFn: () => api.get<WorkflowDto[]>("/workflows", { query: cleaned }),
  });
}

export function useWorkflowRuns(query?: Record<string, unknown>): UseQueryResult<Paginated<WorkflowRunDto>> {
  const cleaned = clean(query);
  return useQuery({
    queryKey: queryKeys.workflowRuns(cleaned),
    queryFn: () => api.get<Paginated<WorkflowRunDto>>("/workflows/runs", { query: cleaned }),
  });
}

export function useWorkflowRunsFor(id: string | undefined): UseQueryResult<WorkflowRunDto[]> {
  return useQuery({
    queryKey: queryKeys.workflowRunsFor(id ?? ""),
    queryFn: () => api.get<WorkflowRunDto[]>(`/workflows/${id}/runs`),
    enabled: Boolean(id),
  });
}

export function useCreateWorkflow(): UseMutationResult<WorkflowDto, unknown, WorkflowInput> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post<WorkflowDto>("/workflows", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workflows"] }),
  });
}

export function useUpdateWorkflow(): UseMutationResult<WorkflowDto, unknown, { id: string; input: Partial<WorkflowInput> }> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => api.patch<WorkflowDto>(`/workflows/${id}`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workflows"] }),
  });
}

export function useDeleteWorkflow(): UseMutationResult<unknown, unknown, string> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.delete(`/workflows/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workflows"] }),
  });
}

export function useRunWorkflow(): UseMutationResult<
  { status: string; log: string; runId?: string; nodes?: Array<{ id: string; label: string; status: string; detail: string }>; dryRun?: boolean },
  unknown,
  { id: string; dryRun?: boolean }
> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dryRun }) =>
      api.post(`/workflows/${id}/run${dryRun ? "?dryRun=1" : ""}`, {}),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workflows"] });
      void qc.invalidateQueries({ queryKey: ["workflow-runs"] });
    },
  });
}

export function useRetryWorkflowRun(): UseMutationResult<unknown, unknown, string> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (runId) => api.post(`/workflows/runs/${runId}/retry`, {}),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workflows"] });
      void qc.invalidateQueries({ queryKey: ["workflow-runs"] });
    },
  });
}

export function useDiscardWorkflowRun(): UseMutationResult<unknown, unknown, string> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (runId) => api.post(`/workflows/runs/${runId}/discard`, {}),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workflows"] });
      void qc.invalidateQueries({ queryKey: ["workflow-runs"] });
    },
  });
}

/* ── Reports ──────────────────────────────────────────────────────────── */

export function useReport(name: string, query?: Record<string, unknown>): UseQueryResult<ReportResult> {
  const cleaned = clean(query);
  return useQuery({
    queryKey: queryKeys.report(name, cleaned),
    queryFn: () => api.get<ReportResult>(`/reports/${name}`, { query: cleaned }),
    enabled: Boolean(name),
  });
}

/* ── Organisation / profile ───────────────────────────────────────────── */

export function useCurrentOrganization(): UseQueryResult<Record<string, unknown>> {
  return useQuery({
    queryKey: ["organization", "current"],
    queryFn: () => api.get<Record<string, unknown>>("/organizations/current"),
  });
}

/** Base currency for the signed-in organisation (defaults to INR). */
export function useOrgCurrency(): string {
  const org = useCurrentOrganization();
  const currency = org.data?.["currency"];
  return typeof currency === "string" && currency.trim() ? currency.trim() : "INR";
}

export function useUpdateOrganization(): UseMutationResult<unknown, unknown, Record<string, unknown>> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.patch("/organizations/current", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["organization"] });
      void queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });
}

export function useBranches(): UseQueryResult<unknown[]> {
  return useQuery({
    queryKey: ["organization", "branches"],
    queryFn: () => api.get<unknown[]>("/organizations/current/branches"),
  });
}

export type AttendanceSettingsDto = {
  workingDays: string[];
  shiftStart: string;
  shiftEnd: string;
  graceMinutes: number;
  halfDayAfterMinutes: number;
  autoAbsentAfterMinutes: number;
  leaveAllowance: Record<string, number>;
};

export function useAttendanceSettings(): UseQueryResult<AttendanceSettingsDto> {
  return useQuery({
    queryKey: ["organization", "attendance-settings"],
    queryFn: () => api.get<AttendanceSettingsDto>("/organizations/current/attendance-settings"),
  });
}

export function useUpdateAttendanceSettings(): UseMutationResult<AttendanceSettingsDto, unknown, Partial<AttendanceSettingsDto>> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<AttendanceSettingsDto>) =>
      api.patch<AttendanceSettingsDto>("/organizations/current/attendance-settings", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["organization", "attendance-settings"] });
    },
  });
}

export type ModuleStatusesDto = {
  id: string;
  name: string;
  group: string;
  prefix: string;
  statuses: string[];
  defaultStatuses: string[];
  customised: boolean;
};

export function useModuleStatuses(): UseQueryResult<{ modules: ModuleStatusesDto[] }> {
  return useQuery({
    queryKey: ["organization", "module-statuses"],
    queryFn: () => api.get<{ modules: ModuleStatusesDto[] }>("/organizations/current/module-statuses"),
  });
}

export type ModuleStatusConfig = {
  statuses: Record<string, string[]>;
  /** Old status name -> new name, per module. */
  renames?: Record<string, Record<string, string>>;
};

export function useUpdateModuleStatuses(): UseMutationResult<
  { statuses: Record<string, string[]> },
  unknown,
  ModuleStatusConfig
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ statuses, renames }: ModuleStatusConfig) =>
      api.put<{ statuses: Record<string, string[]> }>("/organizations/current/module-statuses", {
        statuses,
        ...(renames && Object.keys(renames).length > 0 ? { renames } : {}),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["organization", "module-statuses"] });
      // A rename rewrites records, so every lead read is stale too.
      void queryClient.invalidateQueries({ queryKey: ["workspace"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

/* ── Integrations / tools / academy ───────────────────────────────────── */

export function useIntegrations(): UseQueryResult<unknown> {
  return useQuery({
    queryKey: ["integrations"],
    queryFn: () => api.get("/integrations"),
  });
}

export function useTools(): UseQueryResult<unknown> {
  return useQuery({
    queryKey: queryKeys.tools,
    queryFn: () => api.get("/tools"),
  });
}


/* ── Universal search ─────────────────────────────────────────────────── */

export function useSearch(term: string): UseQueryResult<SearchResultDto> {
  return useQuery({
    queryKey: queryKeys.search(term),
    queryFn: () => api.get<SearchResultDto>("/search", { query: { q: term } }),
    enabled: term.trim().length >= 2,
    staleTime: 15_000,
  });
}

/* ── Billing (SaaS subscription) ──────────────────────────────────────── */

/** Every purchasable plan, for the Billing → Plans grid. */
export function useBillingPlans(): UseQueryResult<BillingPlanDto[]> {
  return useQuery({
    queryKey: queryKeys.billing("plans"),
    queryFn: () => api.get<BillingPlanDto[]>("/billing/plans"),
    staleTime: 5 * 60_000,
  });
}

/** The tenant's current subscription, plan limits and live usage. */
export function useSubscription(): UseQueryResult<SubscriptionResponseDto> {
  return useQuery({
    queryKey: queryKeys.billing("subscription"),
    queryFn: () => api.get<SubscriptionResponseDto>("/billing/subscription"),
  });
}

/**
 * Cancel or resume the current plan.
 *
 * Plan and seat changes are deliberately rejected by the API — only the
 * account manager or the billing webhook can move a tenant onto a paid plan —
 * so this mutation carries just the cancel/resume flag.
 */
export function useUpdateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { cancelAtPeriodEnd: boolean }) =>
      api.patch("/billing/subscription", input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.billing("subscription") });
    },
  });
}

/** Billing history (empty until a billing provider is connected). */
export function useBillingInvoices(): UseQueryResult<BillingInvoicesDto> {
  return useQuery({
    queryKey: queryKeys.billing("invoices"),
    queryFn: () => api.get<BillingInvoicesDto>("/billing/invoices"),
  });
}

/* ── Platform admin console ─────────────────────────────────────────────── */

/** Cross-tenant metrics for the super-admin overview. */
export function usePlatformOverview(enabled = true): UseQueryResult<PlatformOverviewDto> {
  return useQuery({
    queryKey: queryKeys.platform("overview"),
    queryFn: () => api.get<PlatformOverviewDto>("/platform/overview"),
    enabled,
    staleTime: 60_000,
  });
}

/** Paginated, searchable company list. */
export function usePlatformCompanies(
  query: { q?: string; status?: string; plan?: string; page?: number; pageSize?: number },
  enabled = true,
): UseQueryResult<PlatformCompanyListDto> {
  return useQuery({
    queryKey: queryKeys.platform("organizations", query),
    queryFn: () => api.get<PlatformCompanyListDto>("/platform/organizations", { query }),
    enabled,
    placeholderData: (previous) => previous,
  });
}

/** One company with subscription, usage, members, invoices and activity. */
export function usePlatformCompany(
  id: string | null,
): UseQueryResult<PlatformCompanyDetailDto> {
  return useQuery({
    queryKey: queryKeys.platform("organization", { id }),
    queryFn: () => api.get<PlatformCompanyDetailDto>(`/platform/organizations/${id}`),
    enabled: Boolean(id),
    staleTime: 15_000,
  });
}

/** Every plan with its subscriber count and MRR contribution. */
export function usePlatformPlans(enabled = true): UseQueryResult<PlatformPlanDto[]> {
  return useQuery({
    queryKey: queryKeys.platform("plans"),
    queryFn: () => api.get<PlatformPlanDto[]>("/platform/plans"),
    enabled,
  });
}

/** All platform invoices across companies. */
export function usePlatformInvoices(
  query: { q?: string; status?: string; page?: number; pageSize?: number },
  enabled = true,
): UseQueryResult<PlatformInvoiceListDto> {
  return useQuery({
    queryKey: queryKeys.platform("invoices", query),
    queryFn: () => api.get<PlatformInvoiceListDto>("/platform/invoices", { query }),
    enabled,
    placeholderData: (previous) => previous,
  });
}

/** Paginated audit log for a single customer company. */
export function usePlatformCompanyAudit(
  id: string | null,
  query: { q?: string; module?: string; page?: number; pageSize?: number },
) {
  return useQuery({
    queryKey: queryKeys.platform("organization-audit", { id, ...query }),
    queryFn: () =>
      api.get<import("./types").PlatformAuditLogListDto>(
        `/platform/organizations/${id}/audit`,
        { query },
      ),
    enabled: Boolean(id),
    placeholderData: (previous) => previous,
    staleTime: 15_000,
  });
}

/** Storage stats (file count + bytes) for a single customer company. */
export function usePlatformCompanyStorage(id: string | null) {
  return useQuery({
    queryKey: queryKeys.platform("organization-storage", { id }),
    queryFn: () =>
      api.get<import("./types").PlatformStorageDto>(
        `/platform/organizations/${id}/storage`,
      ),
    enabled: Boolean(id),
    staleTime: 60_000,
  });
}

/** Invalidates every platform view plus tenant billing after a write. */
export function useInvalidatePlatform() {
  const qc = useQueryClient();
  return useCallback(() => {
    void qc.invalidateQueries({ queryKey: ["platform"] });
    void qc.invalidateQueries({ queryKey: ["billing"] });
  }, [qc]);
}

/* ── Payment ledger ───────────────────────────────────────────────────── */

export type LedgerPaymentDto = {
  id: string;
  moduleId: string;
  reference: string;
  kind: "payment" | "refund";
  receiptNo: string | null;
  referenceNo: string;
  note: string;
  amount: number;
  currency: string;
  method: string;
  status: string;
  paidOn: string;
  createdAt: string;
};

export type LedgerTotalsDto = {
  received: number;
  refunded: number;
  net: number;
  balance: number;
  count: number;
};

export type LedgerResponse = { items: LedgerPaymentDto[]; totals: LedgerTotalsDto | null };

export type PaymentInput = {
  module: "finance" | "bookings";
  reference: string;
  amount: number;
  currency?: string;
  method?: string;
  kind?: "payment" | "refund";
  referenceNo?: string;
  note?: string;
  paidOn?: string;
};

/** The ledger rows (receipts/refunds) and totals for one invoice or booking. */
export function usePaymentLedger(
  moduleId: string,
  reference: string | undefined,
): UseQueryResult<LedgerResponse> {
  return useQuery({
    queryKey: ["payments", moduleId, reference ?? ""],
    queryFn: () => api.get<LedgerResponse>("/payments", { query: { module: moduleId, reference } }),
    enabled: Boolean(reference),
  });
}

export function useRecordPayment(): UseMutationResult<LedgerResponse, unknown, PaymentInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post<LedgerResponse>("/payments", input),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["payments", variables.module, variables.reference] });
      void queryClient.invalidateQueries({ queryKey: ["workspace"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeletePayment(): UseMutationResult<
  unknown,
  unknown,
  { id: string; module: string; reference: string }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => api.delete(`/payments/${id}`),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["payments", variables.module, variables.reference] });
      void queryClient.invalidateQueries({ queryKey: ["workspace"] });
    },
  });
}

/* ── GST working paper (authoritative per-invoice totals) ─────────────── */

export type TaxSummaryLine = {
  reference: string;
  name: string;
  date: string;
  rate: number;
  taxable: number;
  tax: number;
  tcs: number;
  tcsRate: number;
  total: number;
};

/**
 * The GST working paper. Its per-invoice lines come from the same engine as
 * the invoice PDF and the GSTR exports, so the invoice screen can show the
 * tax that will actually be filed instead of re-deriving it in the browser.
 */
export function useFinanceTaxSummary(): UseQueryResult<{ invoices: TaxSummaryLine[] }> {
  return useQuery({
    queryKey: ["finance", "tax-summary"],
    queryFn: () => api.get<{ invoices: TaxSummaryLine[] }>("/finance/tax-summary"),
    staleTime: 60_000,
  });
}

/* ── GSTR-1 / GSTR-3B returns ──────────────────────────────────────────── */

export type Gstr1Report = {
  period: { from: string; to: string };
  b2b: Array<{
    gstin: string;
    name: string;
    invoices: Array<{
      reference: string;
      date: string;
      rate: number;
      taxable: number;
      igst: number;
      cgst: number;
      sgst: number;
      total: number;
    }>;
  }>;
  b2c: Array<{
    rate: number;
    taxable: number;
    igst: number;
    cgst: number;
    sgst: number;
    total: number;
  }>;
  exports: Array<{
    reference: string;
    date: string;
    taxable: number;
    igst: number;
  }>;
  creditNotes: Array<{
    reference: string;
    invoiceReference: string;
    amount: number;
    gstRate: number;
    customerGstin: string;
    date: string;
  }>;
  totals: {
    taxable: number;
    igst: number;
    cgst: number;
    sgst: number;
    totalTax: number;
  };
};

export type Gstr3bReport = {
  period: { from: string; to: string };
  outward: {
    taxable: number;
    igst: number;
    cgst: number;
    sgst: number;
    cess: number;
  };
  inward: {
    taxable: number;
    igst: number;
    cgst: number;
    sgst: number;
    cess: number;
  };
  net: {
    igst: number;
    cgst: number;
    sgst: number;
    cess: number;
  };
  creditNotes: Array<{
    reference: string;
    invoiceReference: string;
    amount: number;
    gstRate: number;
    customerGstin: string;
    date: string;
  }>;
};

export function useGstr1(
  params?: { from?: string; to?: string }
): UseQueryResult<Gstr1Report> {
  return useQuery({
    queryKey: ["gst", "gstr1", params],
    queryFn: () => api.get<Gstr1Report>("/gst/gstr1", { query: params ?? {} }),
    staleTime: 60_000,
  });
}

export function useGstr3b(
  params?: { from?: string; to?: string }
): UseQueryResult<Gstr3bReport> {
  return useQuery({
    queryKey: ["gst", "gstr3b", params],
    queryFn: () => api.get<Gstr3bReport>("/gst/gstr3b", { query: params ?? {} }),
    staleTime: 60_000,
  });
}

/* ── GST e-invoice (IRN / QR) ─────────────────────────────────────────── */
export type EInvoiceStatus = {
  hasIrn: boolean;
  irn: string | null;
  ackNo: string | null;
  ackDate: string | null;
  generatedAt: string | null;
};

export type EInvoiceConfig = { configured: boolean; sandbox: boolean };

export type EInvoiceGenerateInput = {
  recordId: string;
  buyerGstin: string;
  buyerName: string;
  buyerAddr: string;
  buyerState: string;
  buyerPincode: string;
};

export type EInvoiceGenerateResult = {
  status: "success" | "not_configured";
  irn?: string;
  ackNo?: string;
  ackDate?: string;
  qrDataUrl?: string;
  message?: string;
};

/** Whether the IRP / e-invoice gateway is configured for this deployment. */
export function useEInvoiceConfig(): UseQueryResult<EInvoiceConfig> {
  return useQuery({
    queryKey: ["einvoice", "config"],
    queryFn: () => api.get<EInvoiceConfig>("/einvoice/config"),
    staleTime: 300_000,
  });
}

/** The IRN status persisted on a finance record. */
export function useEInvoiceStatus(recordId: string | undefined): UseQueryResult<EInvoiceStatus> {
  return useQuery({
    queryKey: ["einvoice", "status", recordId ?? ""],
    queryFn: () => api.get<EInvoiceStatus>(`/einvoice/${recordId}/status`),
    enabled: Boolean(recordId),
  });
}

export function useGenerateEInvoice(): UseMutationResult<
  EInvoiceGenerateResult,
  unknown,
  EInvoiceGenerateInput
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ recordId, ...body }) =>
      api.post<EInvoiceGenerateResult>(`/einvoice/${recordId}/generate`, body),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["einvoice", "status", variables.recordId] });
      void queryClient.invalidateQueries({ queryKey: ["workspace"] });
    },
  });
}

/* ── Credit notes ─────────────────────────────────────────────────────── */

export type CreditNoteDto = {
  id: string;
  reference: string;
  invoiceReference: string;
  customerName: string;
  customerGstin: string;
  reason: string;
  amount: number;
  currency: string;
  gstRate: number;
  taxableValue: number;
  taxAmount: number;
  status: string;
  issuedOn: string;
  appliedAt: string | null;
  appliesToReference: string;
  createdAt: string;
};

export type CreditNotesResponse = {
  items: CreditNoteDto[];
  totals: { credited: number; tax: number; count: number };
};

export type CreditNoteInput = {
  invoiceReference?: string;
  customerName?: string;
  customerGstin?: string;
  reason: string;
  amount: number;
  currency?: string;
  gstRate?: number;
  issuedOn?: string;
};

/** Credit notes, optionally filtered to one invoice. */
export function useCreditNotes(query?: {
  invoiceReference?: string;
  status?: string;
}): UseQueryResult<CreditNotesResponse> {
  return useQuery({
    queryKey: ["credit-notes", query ?? {}],
    queryFn: () => api.get<CreditNotesResponse>("/credit-notes", { query: query ?? {} }),
  });
}

export function useCreateCreditNote(): UseMutationResult<CreditNoteDto, unknown, CreditNoteInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post<CreditNoteDto>("/credit-notes", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["credit-notes"] });
      void queryClient.invalidateQueries({ queryKey: ["workspace"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useApplyCreditNote(): UseMutationResult<CreditNoteDto, unknown, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.post<CreditNoteDto>(`/credit-notes/${id}/apply`, {}),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["credit-notes"] });
      void queryClient.invalidateQueries({ queryKey: ["workspace"] });
    },
  });
}

export function useCancelCreditNote(): UseMutationResult<CreditNoteDto, unknown, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.post<CreditNoteDto>(`/credit-notes/${id}/cancel`, {}),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["credit-notes"] });
      void queryClient.invalidateQueries({ queryKey: ["workspace"] });
    },
  });
}

export type { PaginatedQuery };

/* ── Visa desk ────────────────────────────────────────────────────────── */

const VISA_KEY = ["visa"] as const;

export function useVisaChecklist(recordId: string | undefined): UseQueryResult<VisaChecklistResponse> {
  return useQuery({
    queryKey: [...VISA_KEY, recordId ?? "", "checklist"],
    queryFn: () => api.get<VisaChecklistResponse>(`/visa/${recordId}/checklist`),
    enabled: Boolean(recordId),
  });
}

export function useVisaPending(): UseQueryResult<VisaPendingDto[]> {
  return useQuery({
    queryKey: [...VISA_KEY, "pending"],
    queryFn: () => api.get<VisaPendingDto[]>("/visa/pending"),
  });
}

const invalidateVisa = (qc: ReturnType<typeof useQueryClient>) =>
  void qc.invalidateQueries({ queryKey: VISA_KEY });

export function useUpdateVisaItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      id: string;
      input: { status?: VisaChecklistItemDto["status"]; note?: string; required?: boolean; label?: string };
    }) => api.patch<VisaChecklistItemDto>(`/visa/items/${vars.id}`, vars.input),
    onSuccess: () => invalidateVisa(qc),
  });
}

export function useAddVisaItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { recordId: string; label: string; required?: boolean }) =>
      api.post<VisaChecklistItemDto>(`/visa/${vars.recordId}/checklist`, {
        label: vars.label,
        required: vars.required ?? true,
      }),
    onSuccess: () => invalidateVisa(qc),
  });
}

export function useDeleteVisaItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<{ deleted: boolean }>(`/visa/items/${id}`),
    onSuccess: () => invalidateVisa(qc),
  });
}

export function useSendVisaWhatsApp() {
  return useMutation({
    mutationFn: (vars: { recordId: string; to?: string; note?: string }) =>
      api.post<{ status: string; to: string; reference: string; missing: string[] }>(
        `/visa/${vars.recordId}/whatsapp`,
        { to: vars.to, note: vars.note },
      ),
  });
}

export function useSendVisaEmail() {
  return useMutation({
    mutationFn: (vars: { recordId: string; to?: string; note?: string }) =>
      api.post<{ status: string; to: string; reference: string }>(`/visa/${vars.recordId}/email`, {
        to: vars.to,
        note: vars.note,
      }),
  });
}

export function useVisaRemind() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (recordId: string) =>
      api.post<{ taskId: string; missing: string[]; message: string }>(`/visa/${recordId}/remind`, {}),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tasks"] });
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

/* ── Hotel rate card ──────────────────────────────────────────────────── */

export function useHotelRates(query?: { q?: string; city?: string; inactive?: boolean }): UseQueryResult<HotelRateListDto> {
  return useQuery({
    queryKey: ["hotel-rates", clean(query as Record<string, unknown> | undefined)],
    queryFn: () =>
      api.get<HotelRateListDto>("/hotel-rates", {
        query: clean(query as Record<string, unknown> | undefined),
      }),
  });
}

/**
 * Sell-side rate options for the quotation composer. Separate from
 * `useHotelRates` because this payload never carries cost or margin.
 */
export function useRateCardOptions(query?: {
  q?: string;
  city?: string;
  checkIn?: string;
  checkOut?: string;
  mealPlan?: string;
  includeInvalid?: boolean;
}): UseQueryResult<{ items: RateCardOptionDto[] }> {
  return useQuery({
    queryKey: ["hotel-rates", "quote-options", clean(query as Record<string, unknown> | undefined)],
    queryFn: () =>
      api.get<{ items: RateCardOptionDto[] }>("/hotel-rates/quote-options", {
        query: clean(query as Record<string, unknown> | undefined),
      }),
    staleTime: 60_000,
  });
}

/* ── Phase 1: normalized rate masters, supplier directory, quote engine ── */

const invalidateKey = (qc: ReturnType<typeof useQueryClient>, key: readonly unknown[]) =>
  void qc.invalidateQueries({ queryKey: key });

/** Creates / updates / deletes a contracted hotel rate. */
export function useCreateHotelRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      api.post<{ rate: HotelRateDto }>("/hotel-rates", input),
    onSuccess: () => invalidateKey(qc, ["hotel-rates"]),
  });
}
export function useUpdateHotelRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; input: Record<string, unknown> }) =>
      api.patch<{ rate: HotelRateDto }>(`/hotel-rates/${encodeURIComponent(vars.id)}`, vars.input),
    onSuccess: () => invalidateKey(qc, ["hotel-rates"]),
  });
}
export function useDeleteHotelRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/hotel-rates/${encodeURIComponent(id)}`),
    onSuccess: () => invalidateKey(qc, ["hotel-rates"]),
  });
}

/** Activity / sightseeing rate master. */
export function useActivityRates(query?: { q?: string; city?: string; inactive?: boolean }): UseQueryResult<ActivityRateListDto> {
  return useQuery({
    queryKey: ["activity-rates", clean(query as Record<string, unknown> | undefined)],
    queryFn: () =>
      api.get<ActivityRateListDto>("/activity-rates", {
        query: clean(query as Record<string, unknown> | undefined),
      }),
  });
}
export function useActivityRateOptions(query?: { q?: string; city?: string; checkIn?: string; checkOut?: string; includeInvalid?: boolean }): UseQueryResult<{ items: ActivityRateOptionDto[] }> {
  return useQuery({
    queryKey: ["activity-rates", "quote-options", clean(query as Record<string, unknown> | undefined)],
    queryFn: () =>
      api.get<{ items: ActivityRateOptionDto[] }>("/activity-rates/quote-options", {
        query: clean(query as Record<string, unknown> | undefined),
      }),
    staleTime: 60_000,
  });
}
export function useCreateActivityRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      api.post<{ rate: ActivityRateDto }>("/activity-rates", input),
    onSuccess: () => invalidateKey(qc, ["activity-rates"]),
  });
}
export function useUpdateActivityRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; input: Record<string, unknown> }) =>
      api.patch<{ rate: ActivityRateDto }>(`/activity-rates/${encodeURIComponent(vars.id)}`, vars.input),
    onSuccess: () => invalidateKey(qc, ["activity-rates"]),
  });
}
export function useDeleteActivityRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/activity-rates/${encodeURIComponent(id)}`),
    onSuccess: () => invalidateKey(qc, ["activity-rates"]),
  });
}

/** Transport / cab rate master. */
export function useTransportRates(query?: { q?: string; city?: string; inactive?: boolean }): UseQueryResult<TransportRateListDto> {
  return useQuery({
    queryKey: ["transport-rates", clean(query as Record<string, unknown> | undefined)],
    queryFn: () =>
      api.get<TransportRateListDto>("/transport-rates", {
        query: clean(query as Record<string, unknown> | undefined),
      }),
  });
}
export function useTransportRateOptions(query?: { q?: string; city?: string; checkIn?: string; checkOut?: string; includeInvalid?: boolean }): UseQueryResult<{ items: TransportRateOptionDto[] }> {
  return useQuery({
    queryKey: ["transport-rates", "quote-options", clean(query as Record<string, unknown> | undefined)],
    queryFn: () =>
      api.get<{ items: TransportRateOptionDto[] }>("/transport-rates/quote-options", {
        query: clean(query as Record<string, unknown> | undefined),
      }),
    staleTime: 60_000,
  });
}
export function useCreateTransportRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      api.post<{ rate: TransportRateDto }>("/transport-rates", input),
    onSuccess: () => invalidateKey(qc, ["transport-rates"]),
  });
}
export function useUpdateTransportRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; input: Record<string, unknown> }) =>
      api.patch<{ rate: TransportRateDto }>(`/transport-rates/${encodeURIComponent(vars.id)}`, vars.input),
    onSuccess: () => invalidateKey(qc, ["transport-rates"]),
  });
}
export function useDeleteTransportRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/transport-rates/${encodeURIComponent(id)}`),
    onSuccess: () => invalidateKey(qc, ["transport-rates"]),
  });
}

/** Hotel room allotments + atomic hold/release. */
export function useHotelAllotments(query?: Record<string, unknown>): UseQueryResult<HotelAllotmentListDto> {
  return useQuery({
    queryKey: ["hotel-allotments", clean(query)],
    queryFn: () => api.get<HotelAllotmentListDto>("/hotel-allotments", { query: clean(query) }),
  });
}
export function useCreateHotelAllotment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      api.post<HotelAllotmentDto>("/hotel-allotments", input),
    onSuccess: () => invalidateKey(qc, ["hotel-allotments"]),
  });
}
export function useUpdateHotelAllotment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; input: Record<string, unknown> }) =>
      api.patch<HotelAllotmentDto>(`/hotel-allotments/${encodeURIComponent(vars.id)}`, vars.input),
    onSuccess: () => invalidateKey(qc, ["hotel-allotments"]),
  });
}
export function useDeleteHotelAllotment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/hotel-allotments/${encodeURIComponent(id)}`),
    onSuccess: () => invalidateKey(qc, ["hotel-allotments"]),
  });
}
export function useHoldHotelAllotment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      id: string;
      rooms: number;
      recordId?: string | null;
      moduleId?: string;
      checkIn?: string;
      checkOut?: string;
      idempotencyKey?: string;
    }) =>
      api.post<HotelAllotmentDto>(`/hotel-allotments/${encodeURIComponent(vars.id)}/hold`, {
        rooms: vars.rooms,
        recordId: vars.recordId ?? null,
        moduleId: vars.moduleId ?? "quotations",
        checkIn: vars.checkIn ?? "",
        checkOut: vars.checkOut ?? "",
        idempotencyKey: vars.idempotencyKey,
      }),
    onSuccess: () => invalidateKey(qc, ["hotel-allotments"]),
  });
}
export function useReleaseHotelAllotment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; rooms?: number; holdId?: string | null }) =>
      api.post<HotelAllotmentDto>(`/hotel-allotments/${encodeURIComponent(vars.id)}/release`, {
        rooms: vars.rooms,
        holdId: vars.holdId ?? null,
      }),
    onSuccess: () => invalidateKey(qc, ["hotel-allotments"]),
  });
}

/** Canonical supplier directory. */
export function useSupplierDirectory(query?: { q?: string }): UseQueryResult<{ items: SupplierDirectoryItemDto[]; categories: string[]; statuses: string[] }> {
  return useQuery({
    queryKey: ["suppliers", "directory", clean(query as Record<string, unknown> | undefined)],
    queryFn: () =>
      api.get<{ items: SupplierDirectoryItemDto[]; categories: string[]; statuses: string[] }>(
        "/suppliers/directory",
        { query: clean(query as Record<string, unknown> | undefined) },
      ),
  });
}
export function useCreateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      api.post<{ supplier: SupplierDirectoryItemDto }>("/suppliers/directory", input),
    onSuccess: () => invalidateKey(qc, ["suppliers"]),
  });
}
export function useUpdateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; input: Record<string, unknown> }) =>
      api.patch<{ supplier: SupplierDirectoryItemDto }>(
        `/suppliers/directory/${encodeURIComponent(vars.id)}`,
        vars.input,
      ),
    onSuccess: () => invalidateKey(qc, ["suppliers"]),
  });
}
export function useDeleteSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/suppliers/directory/${encodeURIComponent(id)}`),
    onSuccess: () => invalidateKey(qc, ["suppliers"]),
  });
}

/** Server-side quotation pricing preview (never persists). */
export function useQuotePricingPreview() {
  return useMutation({
    mutationFn: (input: {
      recordId?: string;
      lines: QuoteLineInputDto[];
      currency?: string;
      scope?: "DOMESTIC" | "INTERNATIONAL";
      taxMode?: "intra" | "inter";
      pax?: number;
      allowInvalidRates?: boolean;
    }) => api.post<QuotePricingPreviewDto>("/quotes/pricing/preview", input),
  });
}

/** Immutable server quotation versions. */
export function useQuoteVersions(recordId: string | undefined): UseQueryResult<{ items: QuotationVersionDto[] }> {
  return useQuery({
    queryKey: ["quotes", recordId, "versions"],
    queryFn: () => api.get<{ items: QuotationVersionDto[] }>(`/quotes/${encodeURIComponent(recordId ?? "")}/versions`),
    enabled: Boolean(recordId),
    retry: false,
  });
}
export function useQuoteVersion(recordId: string | undefined, version: number | null): UseQueryResult<QuotationVersionDto> {
  return useQuery({
    queryKey: ["quotes", recordId, "versions", version],
    queryFn: () =>
      api.get<QuotationVersionDto>(`/quotes/${encodeURIComponent(recordId ?? "")}/versions/${version}`),
    enabled: Boolean(recordId) && version !== null,
    retry: false,
  });
}
export function useQuoteVersionDiff(recordId: string | undefined, from: number | null, to: number | null): UseQueryResult<QuoteVersionDiffDto> {
  return useQuery({
    queryKey: ["quotes", recordId, "versions", "diff", from, to],
    queryFn: () =>
      api.get<QuoteVersionDiffDto>(
        `/quotes/${encodeURIComponent(recordId ?? "")}/versions/diff`,
        { query: { from, to } },
      ),
    enabled: Boolean(recordId) && from !== null && to !== null,
    retry: false,
  });
}
export function useRestoreQuoteVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { recordId: string; version: number }) =>
      api.post<{ version: QuotationVersionDto; restoredFrom: number }>(
        `/quotes/${encodeURIComponent(vars.recordId)}/versions/${vars.version}/restore`,
        {},
      ),
    onSuccess: (_data, vars) => {
      invalidateKey(qc, ["quotes", vars.recordId]);
      void qc.invalidateQueries({ queryKey: ["workspace", "quotations"] });
    },
  });
}
export function useCreateQuoteVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { recordId: string; label?: string }) =>
      api.post<{ version: QuotationVersionDto }>(
        `/quotes/${encodeURIComponent(vars.recordId)}/versions`,
        { label: vars.label },
      ),
    onSuccess: (_data, vars) => invalidateKey(qc, ["quotes", vars.recordId]),
  });
}

/** Budget / Standard / Luxury quote options. */
export function useQuoteOptions(recordId: string | undefined): UseQueryResult<{ items: QuoteOptionDto[]; includeCosts: boolean }> {
  return useQuery({
    queryKey: ["quotes", recordId, "options"],
    queryFn: () =>
      api.get<{ items: QuoteOptionDto[]; includeCosts: boolean }>(
        `/quotes/${encodeURIComponent(recordId ?? "")}/options`,
      ),
    enabled: Boolean(recordId),
    retry: false,
  });
}
export function useCompareQuoteOptions(recordId: string | undefined): UseQueryResult<QuoteOptionCompareDto> {
  return useQuery({
    queryKey: ["quotes", recordId, "options", "compare"],
    queryFn: () =>
      api.get<QuoteOptionCompareDto>(`/quotes/${encodeURIComponent(recordId ?? "")}/options/compare`),
    enabled: Boolean(recordId),
    retry: false,
  });
}
export function useCreateQuoteOption() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      recordId: string;
      input: { name: string; description?: string; isRecommended?: boolean; lines?: QuoteLineInputDto[] };
    }) => api.post<{ option: QuoteOptionDto }>(`/quotes/${encodeURIComponent(vars.recordId)}/options`, vars.input),
    onSuccess: (_data, vars) => invalidateKey(qc, ["quotes", vars.recordId]),
  });
}
export function useUpdateQuoteOption() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      recordId: string;
      optionId: string;
      input: Record<string, unknown>;
    }) =>
      api.patch<{ option: QuoteOptionDto }>(
        `/quotes/${encodeURIComponent(vars.recordId)}/options/${encodeURIComponent(vars.optionId)}`,
        vars.input,
      ),
    onSuccess: (_data, vars) => invalidateKey(qc, ["quotes", vars.recordId]),
  });
}
export function useDeleteQuoteOption() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { recordId: string; optionId: string }) =>
      api.delete(`/quotes/${encodeURIComponent(vars.recordId)}/options/${encodeURIComponent(vars.optionId)}`),
    onSuccess: (_data, vars) => invalidateKey(qc, ["quotes", vars.recordId]),
  });
}
export function usePresentQuoteOption() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { recordId: string; optionId: string }) =>
      api.post<{ option: QuoteOptionDto }>(
        `/quotes/${encodeURIComponent(vars.recordId)}/options/${encodeURIComponent(vars.optionId)}/present`,
        {},
      ),
    onSuccess: (_data, vars) => invalidateKey(qc, ["quotes", vars.recordId]),
  });
}

/** Public customer decision on a shared quotation link. */
export function useRespondPublicQuote() {
  return useMutation({
    mutationFn: (vars: {
      token: string;
      decision: "accept" | "decline" | "comment";
      optionId?: string | null;
      comment?: string;
    }) => {
      const { token, ...body } = vars;
      return api.post<PublicQuoteRespondResultDto>(
        `/public/quote/${encodeURIComponent(token)}/respond`,
        body,
        { auth: false },
      );
    },
  });
}

/* ── Promotional flyers ───────────────────────────────────────────────── */

export function useFlyerTemplates(): UseQueryResult<{ templates: FlyerTemplateDto[] }> {
  return useQuery({
    queryKey: ["flyers", "templates"],
    queryFn: () => api.get<{ templates: FlyerTemplateDto[] }>("/flyers/templates"),
  });
}

/** Files the rendered poster in the Assets Library. */
export function useSaveFlyer(): UseMutationResult<FlyerSavedDto, unknown, FlyerInputDto> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: FlyerInputDto) => api.post<FlyerSavedDto>("/flyers/save", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["assets"] });
    },
  });
}

/** Sends the rendered poster to a customer as a WhatsApp document. */
export function useShareFlyer(): UseMutationResult<
  FlyerShareResultDto,
  unknown,
  FlyerInputDto & { to: string; caption?: string }
> {
  return useMutation({
    mutationFn: (input: FlyerInputDto & { to: string; caption?: string }) =>
      api.post<FlyerShareResultDto>("/flyers/share", input),
  });
}

/* ── Itinerary catalog ────────────────────────────────────────────────── */

export type ItineraryTemplateSummaryDto = {
  id: string;
  name: string;
  destination: string;
  state: string | null;
  country: string;
  category: string;
  summary: string | null;
  nights: number;
  totalDays: number;
  travellers: number;
  pricePerPerson: number;
  currency: string;
  isGlobal: boolean;
  dayCount: number;
  createdAt: string;
  updatedAt: string;
};

export type ItineraryTemplateDayDto = {
  id: string;
  dayNumber: number;
  title: string;
  description: string | null;
  activities: string[];
  meals: string;
};

export type ItineraryTemplateDetailDto = ItineraryTemplateSummaryDto & {
  days: ItineraryTemplateDayDto[];
};

export type ItineraryCatalogPage = {
  items: ItineraryTemplateSummaryDto[];
  total: number;
  limit: number;
  offset: number;
};

/**
 * List templates from the backend catalog (global + this agency's own).
 * Falls back to an empty list while loading so the UI can render the local
 * seed data as a fallback without crashing.
 */
export function useItineraryCatalog(query?: {
  q?: string;
  destination?: string;
  category?: string;
  limit?: number;
}): UseQueryResult<ItineraryCatalogPage> {
  const cleaned = clean(query as Record<string, unknown> | undefined);
  return useQuery({
    queryKey: ["itinerary-catalog", "templates", cleaned],
    queryFn: () =>
      api.get<ItineraryCatalogPage>("/itinerary-catalog/templates", {
        query: { limit: 200, ...cleaned },
      }),
    staleTime: 5 * 60_000,
  });
}

/** Full detail (with days) for a single template, fetched on demand. */
export function useItineraryTemplateDetail(
  id: string | null,
): UseQueryResult<{ template: ItineraryTemplateDetailDto }> {
  return useQuery({
    queryKey: ["itinerary-catalog", "template", id ?? ""],
    queryFn: () =>
      api.get<{ template: ItineraryTemplateDetailDto }>(
        `/itinerary-catalog/templates/${id}`,
      ),
    enabled: Boolean(id),
    staleTime: 5 * 60_000,
  });
}

export function useCreateItineraryTemplate(): UseMutationResult<
  { template: ItineraryTemplateDetailDto },
  unknown,
  {
    name: string;
    destination: string;
    category: string;
    nights?: number;
    travellers?: number;
    pricePerPerson?: number;
    summary?: string;
    days: Array<{ title: string; description?: string; activities?: string[]; meals?: string }>;
  }
> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input) =>
      api.post<{ template: ItineraryTemplateDetailDto }>(
        "/itinerary-catalog/templates",
        input,
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["itinerary-catalog"] }),
  });
}

export function useDeleteItineraryTemplate(): UseMutationResult<unknown, unknown, string> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.delete(`/itinerary-catalog/templates/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["itinerary-catalog"] }),
  });
}

/* ── Finance: expenses, supplier bills, receivables, reconciliation ───── */

const FINANCE_KEY = ["finance"] as const;
const invalidateFinance = (qc: ReturnType<typeof useQueryClient>) =>
  void qc.invalidateQueries({ queryKey: FINANCE_KEY });

export type ExpenseDto = {
  id: string;
  category: string;
  vendor: string;
  vendorGstin: string;
  description: string;
  amount: number;
  currency: string;
  gstRate: number;
  spentOn: string;
  method: string;
  referenceNo: string;
  notes: string;
  createdAt: string;
};

export type ExpenseListResponse = {
  items: ExpenseDto[];
  categories: string[];
  totals: {
    spent: number;
    count: number;
    average: number;
    byCategory: { category: string; amount: number; count: number }[];
  };
};

export type ExpenseInput = {
  category: string;
  vendor?: string;
  vendorGstin?: string;
  description?: string;
  amount: number;
  currency?: string;
  gstRate?: number;
  spentOn?: string;
  method?: string;
  referenceNo?: string;
  notes?: string;
};

/** Office expenses — everything the agency pays beyond a trip's supplier bills. */
export function useExpenses(query?: { from?: string; to?: string }): UseQueryResult<ExpenseListResponse> {
  const cleaned = clean(query as Record<string, unknown> | undefined);
  return useQuery({
    queryKey: [...FINANCE_KEY, "expenses", cleaned],
    queryFn: () => api.get<ExpenseListResponse>("/expenses", { query: cleaned }),
  });
}

export function useCreateExpense(): UseMutationResult<{ expense: ExpenseDto }, unknown, ExpenseInput> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post<{ expense: ExpenseDto }>("/expenses", input),
    onSuccess: () => invalidateFinance(qc),
  });
}

export function useDeleteExpense(): UseMutationResult<{ deleted: boolean }, unknown, string> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.delete<{ deleted: boolean }>(`/expenses/${id}`),
    onSuccess: () => invalidateFinance(qc),
  });
}

export type ProfitAndLoss = {
  period: { from: string; to: string };
  revenue: { net: number; invoiced: number; invoices: number };
  supplierCost: number;
  expenses: number;
  grossProfit: number;
  grossMargin: number | null;
  netProfit: number;
  netMargin: number | null;
  months: { month: string; revenue: number; supplierCost: number; expenses: number; netProfit: number }[];
  expenseCategories: { category: string; amount: number }[];
};

/** Profit & loss for a period — revenue minus supplier cost minus expenses. */
export function useProfitAndLoss(query?: { from?: string; to?: string }, options: { enabled?: boolean } = {}): UseQueryResult<ProfitAndLoss> {
  const cleaned = clean(query as Record<string, unknown> | undefined);
  return useQuery({
    queryKey: [...FINANCE_KEY, "p-and-l", cleaned],
    queryFn: () => api.get<ProfitAndLoss>("/expenses/p-and-l", { query: cleaned }),
    enabled: options.enabled ?? true,
  });
}

export type PayableDto = {
  id: string;
  supplierName: string;
  supplierRecordId: string | null;
  reference: string;
  description: string;
  amount: number;
  currency: string;
  gstRate: number;
  supplierGstin: string;
  dueDate: string | null;
  status: string;
  paid: number;
  balance: number;
  overdue: boolean;
  notes: string;
  poNumber: string;
  poAmount: number | null;
  receivedAmount: number | null;
  invoiceNumber: string;
  invoiceAmount: number | null;
  matchStatus: string;
  matchNote: string;
  matchedAt: string | null;
  createdAt: string;
};

export type PayableListResponse = {
  items: PayableDto[];
  totals: { billed: number; paid: number; outstanding: number; overdue: number; upcoming: number; count: number };
  suppliers: { name: string; outstanding: number; count: number }[];
};

export type PayableInput = {
  supplierName: string;
  supplierGstin?: string;
  reference?: string;
  description?: string;
  amount: number;
  currency?: string;
  gstRate?: number;
  dueDate?: string;
  notes?: string;
};

/** Supplier bills — the money the agency owes hotels, airlines and DMCs. */
export function usePayables(query?: { status?: string; q?: string }): UseQueryResult<PayableListResponse> {
  const cleaned = clean(query as Record<string, unknown> | undefined);
  return useQuery({
    queryKey: [...FINANCE_KEY, "payables", cleaned],
    queryFn: () => api.get<PayableListResponse>("/payables", { query: cleaned }),
  });
}

export function useCreatePayable(): UseMutationResult<{ payable: PayableDto }, unknown, PayableInput> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input) => api.post<{ payable: PayableDto }>("/payables", input),
    onSuccess: () => invalidateFinance(qc),
  });
}

export function useSettlePayable(): UseMutationResult<
  { payable: PayableDto },
  unknown,
  { id: string; amount: number; method?: string; referenceNo?: string; note?: string; paidOn?: string }
> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }) => api.post<{ payable: PayableDto }>(`/payables/${id}/payments`, input),
    onSuccess: () => invalidateFinance(qc),
  });
}

export function useDeletePayable(): UseMutationResult<unknown, unknown, string> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.delete(`/payables/${id}`),
    onSuccess: () => invalidateFinance(qc),
  });
}

export type ReceivablesAgingItem = {
  id: string;
  reference: string;
  name: string;
  amount: number;
  currency: string;
  date: string;
  status: string;
};

export type ReceivablesAging = {
  buckets: {
    label: string;
    count: number;
    amount: number;
    items: ReceivablesAgingItem[];
  }[];
  totalOutstanding: number;
};

/** Invoices still owed, grouped by how overdue they are. */
export function useReceivablesAging(): UseQueryResult<ReceivablesAging> {
  return useQuery({
    queryKey: [...FINANCE_KEY, "receivables-aging"],
    queryFn: () => api.get<ReceivablesAging>("/finance-ext/receivables-aging"),
  });
}

export type ReconciliationItem = {
  paymentId: string;
  amount: number;
  currency: string;
  provider: string;
  status: "matched" | "unmatched" | "partial";
  invoiceId: string;
  invoiceRef: string | null;
  matchedAt: string | null;
  notes: string;
};

export type ReconciliationSummary = {
  total: number;
  matched: number;
  unmatched: number;
  partial: number;
  items: ReconciliationItem[];
};

/** How many recorded payments have been matched to a bank/provider entry. */
export function useReconciliationSummary(): UseQueryResult<ReconciliationSummary> {
  return useQuery({
    queryKey: [...FINANCE_KEY, "reconciliation"],
    queryFn: () => api.get<ReconciliationSummary>("/reconciliation/summary"),
  });
}

export function useRunReconciliation(): UseMutationResult<
  { matched: number; unmatched: number },
  unknown,
  void
> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<{ matched: number; unmatched: number }>("/reconciliation/run", {}),
    onSuccess: () => invalidateFinance(qc),
  });
}

export type BankStatementItem = {
  id: string;
  txnDate: string;
  description: string;
  reference: string;
  amount: number;
  direction: "credit" | "debit";
  balance: number | null;
  matchedPaymentId: string | null;
  matchedAt: string | null;
  matchedInvoiceRef: string | null;
  suggestedPaymentId: string | null;
  suggestedInvoiceRef: string | null;
  suggestionReason: string;
};
export type BankStatementResponse = {
  total: number;
  matched: number;
  unmatched: number;
  items: BankStatementItem[];
};
export type BankStatementImportRow = {
  date: string;
  description?: string;
  reference?: string;
  amount: number;
  direction?: "credit" | "debit";
  balance?: number | null;
};

/** Imported bank statement lines with match suggestions. */
export function useBankStatement(): UseQueryResult<BankStatementResponse> {
  return useQuery({
    queryKey: [...FINANCE_KEY, "reconciliation", "statement"],
    queryFn: () => api.get<BankStatementResponse>("/reconciliation/statement"),
  });
}
export function useImportBankStatement(): UseMutationResult<
  { imported: number; skipped: number },
  unknown,
  BankStatementImportRow[]
> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (rows) =>
      api.post<{ imported: number; skipped: number }>("/reconciliation/statement/import", { rows }),
    onSuccess: () => invalidateFinance(qc),
  });
}
export function useMatchBankLine(): UseMutationResult<
  unknown,
  unknown,
  { lineId: string; paymentId: string }
> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ lineId, paymentId }) =>
      api.post(`/reconciliation/statement/${encodeURIComponent(lineId)}/match`, { paymentId }),
    onSuccess: () => invalidateFinance(qc),
  });
}
export function useUnmatchBankLine(): UseMutationResult<unknown, unknown, string> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (lineId) =>
      api.post(`/reconciliation/statement/${encodeURIComponent(lineId)}/unmatch`, {}),
    onSuccess: () => invalidateFinance(qc),
  });
}
export function useDeleteBankLine(): UseMutationResult<unknown, unknown, string> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (lineId) => api.delete(`/reconciliation/statement/${encodeURIComponent(lineId)}`),
    onSuccess: () => invalidateFinance(qc),
  });
}
