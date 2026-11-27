import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { a as api, s as getDatasetVersion } from "./client-DkmsE4TM.mjs";
import { i as useQueryClient, n as useQuery, t as useMutation } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/hooks-BX3CM8Hn.js
var import_react = /* @__PURE__ */ __toESM(require_react());
/**
* React Query bindings for the Traveldesk API.
*
* One hook per resource, with cache keys that make invalidation predictable.
* Screens keep their own presentation state; this file is only the data edge.
*/
var queryKeys = {
	me: ["me"],
	modules: ["workspace", "modules"],
	records: (moduleId, query) => [
		"workspace",
		moduleId,
		"records",
		query ?? {}
	],
	allRecords: (modules, perModule) => [
		"workspace",
		"all-records",
		modules ?? "all",
		perModule ?? 300
	],
	record: (moduleId, id) => [
		"workspace",
		moduleId,
		"record",
		id
	],
	facets: (moduleId) => [
		"workspace",
		moduleId,
		"facets"
	],
	stats: (moduleId, query) => [
		"workspace",
		moduleId,
		"stats",
		query ?? {}
	],
	tasks: (query) => ["tasks", query ?? {}],
	taskSummary: ["tasks", "summary"],
	dashboard: (query) => ["dashboard", query ?? {}],
	counters: ["dashboard", "counters"],
	alerts: ["dashboard", "alerts"],
	conversations: (query) => ["conversations", query ?? {}],
	conversation: (id) => ["conversations", id],
	members: (query) => ["members", query ?? {}],
	attendance: (path, query) => [
		"attendance",
		path,
		query ?? {}
	],
	leaves: (query) => ["leaves", query ?? {}],
	calendar: (query) => ["calendar", query ?? {}],
	report: (name, query) => [
		"reports",
		name,
		query ?? {}
	],
	academy: (path) => ["academy", path],
	dialer: (path) => ["dialer", path],
	tools: ["tools"],
	notificationList: ["notifications"],
	search: (q) => ["search", q],
	campaigns: ["campaigns"],
	botFlows: ["bot-flows"],
	workflows: (query) => ["workflows", query ?? {}],
	workflowRuns: (query) => ["workflow-runs", query ?? {}],
	workflowRunsFor: (id) => [
		"workflows",
		id,
		"runs"
	],
	tags: ["tags"],
	billing: (path) => ["billing", path]
};
var clean = (query) => {
	if (!query) return {};
	const out = {};
	for (const [key, value] of Object.entries(query)) {
		if (value === void 0 || value === null || value === "") continue;
		out[key] = value;
	}
	return out;
};
function useMe() {
	return useQuery({
		queryKey: queryKeys.me,
		queryFn: () => api.get("/auth/me")
	});
}
function useUpdateMyProfile() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.patch("/auth/me", input),
		onSuccess: (user) => {
			qc.setQueryData(queryKeys.me, (current) => current ? {
				...current,
				user
			} : current);
			qc.invalidateQueries({ queryKey: queryKeys.me });
		}
	});
}
function useChangeMyPassword() {
	return useMutation({ mutationFn: (input) => api.post("/auth/change-password", input) });
}
function useModuleRecords(moduleId, query, options = {}) {
	const cleaned = clean(query);
	return useQuery({
		queryKey: queryKeys.records(moduleId, cleaned),
		queryFn: () => api.get(`/workspace/${moduleId}/records`, { query: cleaned }),
		enabled: (options.enabled ?? true) && Boolean(moduleId)
	});
}
function useRecord(moduleId, id) {
	return useQuery({
		queryKey: queryKeys.record(moduleId, id ?? ""),
		queryFn: () => api.get(`/workspace/${moduleId}/records/${id}`),
		enabled: Boolean(moduleId && id)
	});
}
function useModuleFacets(moduleId) {
	return useQuery({
		queryKey: queryKeys.facets(moduleId),
		queryFn: () => api.get(`/workspace/${moduleId}/facets`),
		enabled: Boolean(moduleId)
	});
}
function useModuleStats(moduleId, query) {
	const cleaned = clean(query);
	return useQuery({
		queryKey: queryKeys.stats(moduleId, cleaned),
		queryFn: () => api.get(`/workspace/${moduleId}/stats`, { query: cleaned }),
		enabled: Boolean(moduleId)
	});
}
function useRecordInvalidation(moduleId) {
	const queryClient = useQueryClient();
	return () => {
		queryClient.invalidateQueries({ queryKey: ["workspace"] });
		queryClient.invalidateQueries({ queryKey: ["workspace", "all-records"] });
		queryClient.invalidateQueries({ queryKey: ["dashboard"] });
		queryClient.invalidateQueries({ queryKey: ["tasks"] });
		queryClient.invalidateQueries({ queryKey: ["calendar"] });
		queryClient.invalidateQueries({ queryKey: ["reports"] });
		queryClient.invalidateQueries({ queryKey: ["relations"] });
		queryClient.invalidateQueries({ queryKey: ["timeline"] });
	};
}
function useCreateRecord(moduleId) {
	const invalidate = useRecordInvalidation(moduleId);
	return useMutation({
		mutationFn: (input) => api.post(`/workspace/${moduleId}/records`, input),
		onSuccess: invalidate
	});
}
function useUpdateRecord(moduleId) {
	const invalidate = useRecordInvalidation(moduleId);
	return useMutation({
		mutationFn: ({ id, input }) => api.patch(`/workspace/${moduleId}/records/${id}`, input),
		onSuccess: invalidate
	});
}
function useDeleteRecord(moduleId) {
	const invalidate = useRecordInvalidation(moduleId);
	return useMutation({
		mutationFn: (id) => api.delete(`/workspace/${moduleId}/records/${id}`),
		onSuccess: invalidate
	});
}
function useBulkRecordAction(moduleId) {
	const invalidate = useRecordInvalidation(moduleId);
	return useMutation({
		mutationFn: (payload) => api.post(`/workspace/${moduleId}/records/bulk`, payload),
		onSuccess: invalidate
	});
}
function useTimeline(recordId) {
	return useQuery({
		queryKey: ["timeline", recordId ?? ""],
		queryFn: () => api.get(`/timeline/${recordId}`),
		enabled: Boolean(recordId)
	});
}
function useAddTimelineEvent() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ recordId, ...payload }) => api.post(`/timeline/${recordId}`, payload),
		onSuccess: (_data, variables) => {
			queryClient.invalidateQueries({ queryKey: ["timeline", variables.recordId] });
		}
	});
}
function useCallLogs(query) {
	const cleaned = clean(query);
	return useQuery({
		queryKey: [
			"comms",
			"calls",
			cleaned
		],
		queryFn: () => api.get("/comms", { query: cleaned })
	});
}
function useCallAnalytics(days = 90) {
	return useQuery({
		queryKey: [
			"comms",
			"analytics",
			days
		],
		queryFn: () => api.get("/comms/analytics", { query: { days } })
	});
}
function useLogCall() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.post("/comms", input),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["comms"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard"] });
		}
	});
}
function useTasks(query) {
	const cleaned = clean(query);
	return useQuery({
		queryKey: queryKeys.tasks(cleaned),
		queryFn: () => api.get("/tasks", { query: cleaned })
	});
}
function useCreateTask() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.post("/tasks", input),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard"] });
			queryClient.invalidateQueries({ queryKey: ["calendar"] });
			queryClient.invalidateQueries({ queryKey: ["reports"] });
		}
	});
}
function useUpdateTask() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, input }) => api.patch(`/tasks/${id}`, input),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard"] });
			queryClient.invalidateQueries({ queryKey: ["calendar"] });
			queryClient.invalidateQueries({ queryKey: ["reports"] });
		}
	});
}
function useToggleTask() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id) => api.patch(`/tasks/${id}/toggle`, {}),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard"] });
			queryClient.invalidateQueries({ queryKey: ["calendar"] });
			queryClient.invalidateQueries({ queryKey: ["reports"] });
		}
	});
}
function useDeleteTask() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id) => api.delete(`/tasks/${id}`),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard"] });
		}
	});
}
function useDashboard(query) {
	const cleaned = clean(query);
	return useQuery({
		queryKey: queryKeys.dashboard(cleaned),
		queryFn: () => api.get("/dashboard/overview", { query: cleaned })
	});
}
function useDashboardAlerts() {
	return useQuery({
		queryKey: queryKeys.alerts,
		queryFn: () => api.get("/dashboard/alerts"),
		refetchInterval: 6e4
	});
}
function useNotifications() {
	return useQuery({
		queryKey: queryKeys.notificationList,
		queryFn: () => api.get("/notifications"),
		refetchInterval: 6e4
	});
}
function useMarkNotificationRead() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id) => api.post(`/notifications/${id}/read`, {}),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notificationList })
	});
}
function useMarkAllNotificationsRead() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => api.post("/notifications/read-all", {}),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: queryKeys.notificationList });
			queryClient.invalidateQueries({ queryKey: queryKeys.alerts });
		}
	});
}
function useConversations(query) {
	const cleaned = clean(query);
	return useQuery({
		queryKey: queryKeys.conversations(cleaned),
		queryFn: () => api.get("/conversations", { query: cleaned })
	});
}
function useConversation(id) {
	return useQuery({
		queryKey: queryKeys.conversation(id ?? ""),
		queryFn: () => api.get(`/conversations/${id}`),
		enabled: Boolean(id)
	});
}
function useSendMessage() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ conversationId, ...payload }) => api.post(`/conversations/${conversationId}/messages`, payload),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations"] })
	});
}
function useUpdateConversation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, input }) => api.patch(`/conversations/${id}`, input),
		onSuccess: (_data, variables) => {
			queryClient.invalidateQueries({ queryKey: ["conversations"] });
			queryClient.invalidateQueries({ queryKey: queryKeys.conversation(variables.id) });
		}
	});
}
function useMessageTemplates(channel = "WhatsApp") {
	return useQuery({
		queryKey: [
			"conversations",
			"templates",
			channel
		],
		queryFn: () => api.get("/conversations/templates/list", { query: { channel } })
	});
}
function useCreateMessageTemplate() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.post("/conversations/templates", input),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations", "templates"] })
	});
}
function useUpdateMessageTemplate() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, input }) => api.patch(`/conversations/templates/${id}`, input),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations", "templates"] })
	});
}
function useDeleteMessageTemplate() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id) => api.delete(`/conversations/templates/${id}`),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations", "templates"] })
	});
}
function useMembers(query) {
	const cleaned = clean(query);
	return useQuery({
		queryKey: queryKeys.members(cleaned),
		queryFn: () => api.get("/members", { query: cleaned }),
		staleTime: 3e5
	});
}
function useInviteMember() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.post("/members", input),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["members"] })
	});
}
function useUpdateMember() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, input }) => api.patch(`/members/${id}`, input),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["members"] })
	});
}
function useRoles() {
	return useQuery({
		queryKey: ["roles"],
		queryFn: () => api.get("/roles"),
		staleTime: 3e5
	});
}
function useMemberHierarchy() {
	return useQuery({
		queryKey: ["members", "org-chart"],
		queryFn: () => api.get("/members/org-chart")
	});
}
function useAttendance(path, query) {
	const cleaned = clean(query);
	return useQuery({
		queryKey: queryKeys.attendance(path, cleaned),
		queryFn: () => api.get(`/attendance/${path}`, { query: cleaned })
	});
}
function useLeaves(query) {
	const cleaned = clean(query);
	return useQuery({
		queryKey: queryKeys.leaves(cleaned),
		queryFn: () => api.get("/leaves", { query: cleaned })
	});
}
function useLeaveDecision() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, ...body }) => api.patch(`/leaves/${id}/decision`, body),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["leaves"] })
	});
}
function useCreateLeave() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.post("/leaves", input),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["leaves"] });
			queryClient.invalidateQueries({ queryKey: ["attendance"] });
			queryClient.invalidateQueries({ queryKey: ["calendar"] });
		}
	});
}
function useCalendarEvents(query) {
	const cleaned = clean(query);
	return useQuery({
		queryKey: queryKeys.calendar(cleaned),
		queryFn: () => api.get("/calendar/events", { query: cleaned })
	});
}
function useTodayAgenda() {
	return useQuery({
		queryKey: queryKeys.calendar({ today: true }),
		queryFn: () => api.get("/calendar/today")
	});
}
function useCampaigns() {
	return useQuery({
		queryKey: queryKeys.campaigns,
		queryFn: () => api.get("/campaigns")
	});
}
function useWhatsAppAnalytics() {
	return useQuery({
		queryKey: ["campaigns", "whatsapp-analytics"],
		queryFn: () => api.get("/campaigns/whatsapp/analytics"),
		refetchInterval: 6e4
	});
}
function useCreateCampaign() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.post("/campaigns", input),
		onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.campaigns })
	});
}
function useSendCampaign() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id) => api.post(`/campaigns/${id}/send`, {}),
		onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.campaigns })
	});
}
function useBotFlows() {
	return useQuery({
		queryKey: queryKeys.botFlows,
		queryFn: () => api.get("/bot-flows")
	});
}
function useCreateBotFlow() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.post("/bot-flows", input),
		onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.botFlows })
	});
}
function useUpdateBotFlow() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, input }) => api.patch(`/bot-flows/${id}`, input),
		onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.botFlows })
	});
}
function useToggleBotFlow() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id) => api.post(`/bot-flows/${id}/toggle`, {}),
		onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.botFlows })
	});
}
function useDeleteBotFlow() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id) => api.delete(`/bot-flows/${id}`),
		onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.botFlows })
	});
}
function useTags() {
	return useQuery({
		queryKey: queryKeys.tags,
		queryFn: () => api.get("/tags")
	});
}
function useCreateTag() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.post("/tags", input),
		onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.tags })
	});
}
function useUpdateTag() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, input }) => api.patch(`/tags/${id}`, input),
		onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.tags })
	});
}
function useDeleteTag() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id) => api.delete(`/tags/${id}`),
		onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.tags })
	});
}
function useDialerCampaigns() {
	return useQuery({
		queryKey: queryKeys.dialer("campaigns"),
		queryFn: () => api.get("/dialer", { query: { pageSize: 200 } })
	});
}
function useCreateDialerCampaign() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.post("/dialer", input),
		onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.dialer("campaigns") })
	});
}
function useUpdateDialerCampaign() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, input }) => api.patch(`/dialer/${id}`, input),
		onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.dialer("campaigns") })
	});
}
function useDialerLive(id) {
	return useQuery({
		queryKey: queryKeys.dialer(`live:${id ?? ""}`),
		queryFn: () => api.get(`/dialer/${id}/live`),
		enabled: Boolean(id),
		refetchInterval: 1e4
	});
}
var datasetWrites = /* @__PURE__ */ new Map();
var demoSeedDataEnabled = {
	"BASE_URL": "/",
	"DEV": false,
	"MODE": "production",
	"PROD": true,
	"SSR": true,
	"TSS_DEV_SERVER": "false",
	"TSS_DEV_SSR_STYLES_BASEPATH": "/",
	"TSS_DEV_SSR_STYLES_ENABLED": "true",
	"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
	"TSS_INLINE_CSS_ENABLED": "false",
	"TSS_ROUTER_BASEPATH": "",
	"TSS_SERVER_FN_BASE": "/_serverFn/",
	"VITE_API_URL": "https://api.ci.invalid/api/v1"
}["VITE_DEMO_SEED_DATA"] === "true";
/** Keep the designed sample fixtures in source, but never inject them into a real company's database by default. */
function emptyDataset(value) {
	if (Array.isArray(value)) return [];
	if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, emptyDataset(child)]));
	if (typeof value === "string") return "";
	if (typeof value === "number") return 0;
	if (typeof value === "boolean") return false;
	return value;
}
/** Serialises whole-collection writes so rapid edits cannot arrive out of order. */
function persistDataset(key, task) {
	const next = (datasetWrites.get(key) ?? Promise.resolve()).catch(() => void 0).then(task);
	datasetWrites.set(key, next);
	next.finally(() => {
		if (datasetWrites.get(key) === next) datasetWrites.delete(key);
	});
	return next;
}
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
function usePersistentValue(path, name, seed) {
	const queryClient = useQueryClient();
	const queryKey = [
		"dataset",
		path,
		name
	];
	const query = useQuery({
		queryKey,
		queryFn: () => api.get(`${path}/${name}`),
		staleTime: Infinity,
		retry: false
	});
	const initialValue = demoSeedDataEnabled ? seed : emptyDataset(seed);
	const [value, setLocal] = (0, import_react.useState)(initialValue);
	const valueRef = (0, import_react.useRef)(value);
	valueRef.current = value;
	const seeded = (0, import_react.useRef)(false);
	const touched = (0, import_react.useRef)(false);
	const versionRef = (0, import_react.useRef)(void 0);
	(0, import_react.useEffect)(() => {
		if (query.isLoading || query.isError || query.data === void 0) return;
		const v = getDatasetVersion(`${path}/${name}`);
		if (v !== void 0) versionRef.current = v;
		if (query.data === null) {
			if (seeded.current) return;
			seeded.current = true;
			const initial = touched.current ? valueRef.current : demoSeedDataEnabled ? seed : emptyDataset(seed);
			setLocal(initial);
			valueRef.current = initial;
			if (!demoSeedDataEnabled && !touched.current) {
				queryClient.setQueryData(queryKey, initial);
				return;
			}
			persistDataset(`${path}/${name}`, () => api.put(`${path}/${name}`, { value: initial })).then(() => {
				const v = getDatasetVersion(`${path}/${name}`);
				if (v !== void 0) versionRef.current = v;
				queryClient.setQueryData([
					"dataset",
					path,
					name
				], initial);
			}).catch(() => void 0);
		} else {
			if (touched.current) return;
			setLocal(query.data);
			valueRef.current = query.data;
		}
	}, [
		path,
		name,
		seed,
		query.data,
		query.isLoading,
		query.isError,
		queryClient
	]);
	return [
		value,
		(0, import_react.useCallback)((update) => {
			const previous = valueRef.current;
			const next = typeof update === "function" ? update(previous) : update;
			touched.current = true;
			valueRef.current = next;
			setLocal(next);
			persistDataset(`${path}/${name}`, () => api.put(`${path}/${name}`, { value: next })).then(() => {
				const v = getDatasetVersion(`${path}/${name}`);
				if (v !== void 0) versionRef.current = v;
				queryClient.setQueryData([
					"dataset",
					path,
					name
				], next);
				queryClient.invalidateQueries({ queryKey: ["calendar"] });
				queryClient.invalidateQueries({ queryKey: ["dashboard"] });
				queryClient.invalidateQueries({ queryKey: ["reports"] });
			}).catch((error) => {
				if (error?.status === 409) {
					toast.error("This data changed elsewhere. Refreshing…");
					query.refetch().then((result) => {
						if (result.data != null) {
							valueRef.current = result.data;
							setLocal(result.data);
							touched.current = false;
						}
					});
				} else {
					toast.error("Could not save these changes. They are not stored on the server.");
					query.refetch().then((result) => {
						if (result.data != null) {
							valueRef.current = result.data;
							setLocal(result.data);
							touched.current = false;
						}
					});
				}
			});
		}, [
			path,
			name,
			queryClient,
			query
		]),
		{
			isLoading: query.isLoading,
			isError: query.isError,
			refetch: () => {
				query.refetch();
			}
		}
	];
}
function useMailboxSend() {
	return useMutation({ mutationFn: (input) => api.post("/mailbox/send", input) });
}
function useStaffResetPassword() {
	return useMutation({ mutationFn: (id) => api.post(`/members/${id}/reset-password`, {}) });
}
function useWorkflows(query) {
	const cleaned = clean(query);
	return useQuery({
		queryKey: queryKeys.workflows(cleaned),
		queryFn: () => api.get("/workflows", { query: cleaned })
	});
}
function useWorkflowRuns(query) {
	const cleaned = clean(query);
	return useQuery({
		queryKey: queryKeys.workflowRuns(cleaned),
		queryFn: () => api.get("/workflows/runs", { query: cleaned })
	});
}
function useWorkflowRunsFor(id) {
	return useQuery({
		queryKey: queryKeys.workflowRunsFor(id ?? ""),
		queryFn: () => api.get(`/workflows/${id}/runs`),
		enabled: Boolean(id)
	});
}
function useCreateWorkflow() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.post("/workflows", input),
		onSuccess: () => qc.invalidateQueries({ queryKey: ["workflows"] })
	});
}
function useUpdateWorkflow() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, input }) => api.patch(`/workflows/${id}`, input),
		onSuccess: () => qc.invalidateQueries({ queryKey: ["workflows"] })
	});
}
function useDeleteWorkflow() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id) => api.delete(`/workflows/${id}`),
		onSuccess: () => qc.invalidateQueries({ queryKey: ["workflows"] })
	});
}
function useRunWorkflow() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({ id, dryRun }) => api.post(`/workflows/${id}/run${dryRun ? "?dryRun=1" : ""}`, {}),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ["workflows"] });
			qc.invalidateQueries({ queryKey: ["workflow-runs"] });
		}
	});
}
function useRetryWorkflowRun() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (runId) => api.post(`/workflows/runs/${runId}/retry`, {}),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ["workflows"] });
			qc.invalidateQueries({ queryKey: ["workflow-runs"] });
		}
	});
}
function useDiscardWorkflowRun() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (runId) => api.post(`/workflows/runs/${runId}/discard`, {}),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ["workflows"] });
			qc.invalidateQueries({ queryKey: ["workflow-runs"] });
		}
	});
}
function useReport(name, query) {
	const cleaned = clean(query);
	return useQuery({
		queryKey: queryKeys.report(name, cleaned),
		queryFn: () => api.get(`/reports/${name}`, { query: cleaned }),
		enabled: Boolean(name)
	});
}
function useCurrentOrganization() {
	return useQuery({
		queryKey: ["organization", "current"],
		queryFn: () => api.get("/organizations/current")
	});
}
function useUpdateOrganization() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.patch("/organizations/current", input),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["organization"] });
			queryClient.invalidateQueries({ queryKey: ["me"] });
		}
	});
}
function useBranches() {
	return useQuery({
		queryKey: ["organization", "branches"],
		queryFn: () => api.get("/organizations/current/branches")
	});
}
function useAttendanceSettings() {
	return useQuery({
		queryKey: ["organization", "attendance-settings"],
		queryFn: () => api.get("/organizations/current/attendance-settings")
	});
}
function useUpdateAttendanceSettings() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.patch("/organizations/current/attendance-settings", input),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["organization", "attendance-settings"] });
		}
	});
}
function useModuleStatuses() {
	return useQuery({
		queryKey: ["organization", "module-statuses"],
		queryFn: () => api.get("/organizations/current/module-statuses")
	});
}
function useUpdateModuleStatuses() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (statuses) => api.put("/organizations/current/module-statuses", { statuses }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["organization", "module-statuses"] });
		}
	});
}
function useTools() {
	return useQuery({
		queryKey: queryKeys.tools,
		queryFn: () => api.get("/tools")
	});
}
function useAcademyCourses() {
	return useQuery({
		queryKey: queryKeys.academy("courses"),
		queryFn: () => api.get("/academy/courses")
	});
}
function useUpdateAcademyProgress() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ courseId, percent }) => api.put(`/academy/progress/${courseId}`, { percent }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: queryKeys.academy("courses") });
			queryClient.invalidateQueries({ queryKey: queryKeys.academy("progress") });
		}
	});
}
function useSearch(term) {
	return useQuery({
		queryKey: queryKeys.search(term),
		queryFn: () => api.get("/search", { query: { q: term } }),
		enabled: term.trim().length >= 2,
		staleTime: 15e3
	});
}
/** Every purchasable plan, for the Billing → Plans grid. */
function useBillingPlans() {
	return useQuery({
		queryKey: queryKeys.billing("plans"),
		queryFn: () => api.get("/billing/plans"),
		staleTime: 3e5
	});
}
/** The tenant's current subscription, plan limits and live usage. */
function useSubscription() {
	return useQuery({
		queryKey: queryKeys.billing("subscription"),
		queryFn: () => api.get("/billing/subscription")
	});
}
/**
* Cancel or resume the current plan.
*
* Plan and seat changes are deliberately rejected by the API — only the
* account manager or the billing webhook can move a tenant onto a paid plan —
* so this mutation carries just the cancel/resume flag.
*/
function useUpdateSubscription() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.patch("/billing/subscription", input),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: queryKeys.billing("subscription") });
		}
	});
}
/** Billing history (empty until a billing provider is connected). */
function useBillingInvoices() {
	return useQuery({
		queryKey: queryKeys.billing("invoices"),
		queryFn: () => api.get("/billing/invoices")
	});
}
/** The ledger rows (receipts/refunds) and totals for one invoice or booking. */
function usePaymentLedger(moduleId, reference) {
	return useQuery({
		queryKey: [
			"payments",
			moduleId,
			reference ?? ""
		],
		queryFn: () => api.get("/payments", { query: {
			module: moduleId,
			reference
		} }),
		enabled: Boolean(reference)
	});
}
function useRecordPayment() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.post("/payments", input),
		onSuccess: (_data, variables) => {
			queryClient.invalidateQueries({ queryKey: [
				"payments",
				variables.module,
				variables.reference
			] });
			queryClient.invalidateQueries({ queryKey: ["workspace"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard"] });
		}
	});
}
/**
* The GST working paper. Its per-invoice lines come from the same engine as
* the invoice PDF and the GSTR exports, so the invoice screen can show the
* tax that will actually be filed instead of re-deriving it in the browser.
*/
function useFinanceTaxSummary() {
	return useQuery({
		queryKey: ["finance", "tax-summary"],
		queryFn: () => api.get("/finance/tax-summary"),
		staleTime: 6e4
	});
}
/** The IRN status persisted on a finance record. */
function useEInvoiceStatus(recordId) {
	return useQuery({
		queryKey: [
			"einvoice",
			"status",
			recordId ?? ""
		],
		queryFn: () => api.get(`/einvoice/${recordId}/status`),
		enabled: Boolean(recordId)
	});
}
function useGenerateEInvoice() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ recordId, ...body }) => api.post(`/einvoice/${recordId}/generate`, body),
		onSuccess: (_data, variables) => {
			queryClient.invalidateQueries({ queryKey: [
				"einvoice",
				"status",
				variables.recordId
			] });
			queryClient.invalidateQueries({ queryKey: ["workspace"] });
		}
	});
}
/** Credit notes, optionally filtered to one invoice. */
function useCreditNotes(query) {
	return useQuery({
		queryKey: ["credit-notes", query ?? {}],
		queryFn: () => api.get("/credit-notes", { query: query ?? {} })
	});
}
function useCreateCreditNote() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input) => api.post("/credit-notes", input),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["credit-notes"] });
			queryClient.invalidateQueries({ queryKey: ["workspace"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard"] });
		}
	});
}
function useApplyCreditNote() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id) => api.post(`/credit-notes/${id}/apply`, {}),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["credit-notes"] });
			queryClient.invalidateQueries({ queryKey: ["workspace"] });
		}
	});
}
function useCancelCreditNote() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id) => api.post(`/credit-notes/${id}/cancel`, {}),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["credit-notes"] });
			queryClient.invalidateQueries({ queryKey: ["workspace"] });
		}
	});
}
//#endregion
export { useMemberHierarchy as $, useCurrentOrganization as A, useUpdateConversation as At, useDialerLive as B, useUpdateTask as Bt, useCreateLeave as C, useTodayAgenda as Ct, useCreateTask as D, useUpdateAcademyProgress as Dt, useCreateTag as E, useTools as Et, useDeleteRecord as F, useUpdateMyProfile as Ft, useInviteMember as G, useWorkflows as Gt, useEInvoiceStatus as H, useWhatsAppAnalytics as Ht, useDeleteTag as I, useUpdateOrganization as It, useLogCall as J, useLeaveDecision as K, useDeleteTask as L, useUpdateRecord as Lt, useDashboardAlerts as M, useUpdateMember as Mt, useDeleteBotFlow as N, useUpdateMessageTemplate as Nt, useCreateWorkflow as O, useUpdateAttendanceSettings as Ot, useDeleteMessageTemplate as P, useUpdateModuleStatuses as Pt, useMe as Q, useDeleteWorkflow as R, useUpdateSubscription as Rt, useCreateDialerCampaign as S, useTimeline as St, useCreateRecord as T, useToggleTask as Tt, useFinanceTaxSummary as U, useWorkflowRuns as Ut, useDiscardWorkflowRun as V, useUpdateWorkflow as Vt, useGenerateEInvoice as W, useWorkflowRunsFor as Wt, useMarkAllNotificationsRead as X, useMailboxSend as Y, useMarkNotificationRead as Z, useConversation as _, useSendMessage as _t, useAttendanceSettings as a, useModuleStatuses as at, useCreateCampaign as b, useTags as bt, useBotFlows as c, usePersistentValue as ct, useCalendarEvents as d, useReport as dt, useMembers as et, useCallAnalytics as f, useRetryWorkflowRun as ft, useChangeMyPassword as g, useSendCampaign as gt, useCancelCreditNote as h, useSearch as ht, useAttendance as i, useModuleStats as it, useDashboard as j, useUpdateDialerCampaign as jt, useCreditNotes as k, useUpdateBotFlow as kt, useBranches as l, useRecord as lt, useCampaigns as m, useRunWorkflow as mt, useAddTimelineEvent as n, useModuleFacets as nt, useBillingInvoices as o, useNotifications as ot, useCallLogs as p, useRoles as pt, useLeaves as q, useApplyCreditNote as r, useModuleRecords as rt, useBillingPlans as s, usePaymentLedger as st, useAcademyCourses as t, useMessageTemplates as tt, useBulkRecordAction as u, useRecordPayment as ut, useConversations as v, useStaffResetPassword as vt, useCreateMessageTemplate as w, useToggleBotFlow as wt, useCreateCreditNote as x, useTasks as xt, useCreateBotFlow as y, useSubscription as yt, useDialerCampaigns as z, useUpdateTag as zt };
