/**
 * Smoke test for the modules added in the frontend-parity pass.
 *
 * Run against a running dev server:
 *   PORT=4100 npm run dev
 *   node scripts/smoke-new-modules.mjs
 *
 * Every call goes through the real HTTP API, so a broken route mount, a Zod
 * mismatch or a Prisma field typo fails here instead of in the browser.
 */

const BASE = process.env.API_BASE ?? "http://localhost:4100/api/v1";
const EMAIL = process.env.SEED_EMAIL ?? "owner@horizontravel.in";
const PASSWORD = process.env.SEED_PASSWORD ?? "Traveldesk@123";

let token = "";
const results = [];

async function call(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text.slice(0, 200) };
  }
  return { status: res.status, json };
}

function check(name, result, predicate) {
  const ok = result.status < 400 && (predicate ? predicate(result.json) : true);
  results.push({ name, status: result.status, ok });
  if (!ok) console.log(`FAIL ${name} (${result.status}) → ${JSON.stringify(result.json).slice(0, 300)}`);
}

const today = new Date().toISOString().slice(0, 10);
const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

// 1. Login ------------------------------------------------------------------
const login = await call("POST", "/auth/login", { email: EMAIL, password: PASSWORD });
token = login.json?.data?.accessToken ?? "";
check("auth login", login, () => Boolean(token));
if (!token) {
  console.log("No token — aborting");
  process.exit(1);
}

// 2. Leave management -------------------------------------------------------
const leave = await call("POST", "/leaves", {
  type: "Casual",
  fromDate: inDays(40),
  toDate: inDays(41),
  reason: "Smoke test leave",
});
check("leave request", leave, (j) => j.data?.days === 2);
const leaveId = leave.json?.data?.id;

const balance = await call("GET", "/leaves/balance");
check("leave balance", balance, (j) => Array.isArray(j.data?.balance));

const team = await call("GET", "/leaves?scope=team&status=Pending");
check("leave register", team, (j) => Array.isArray(j.data?.items));

if (leaveId) {
  const decision = await call("PATCH", `/leaves/${leaveId}/decision`, {
    status: "Approved",
    note: "Approved by smoke test",
  });
  check("leave approve", decision, (j) => j.data?.status === "Approved");
  const cancel = await call("POST", `/leaves/${leaveId}/cancel`);
  check("leave cancel", cancel, (j) => j.data?.status === "Cancelled");
  await call("DELETE", `/leaves/${leaveId}`);
}

// 3. Auto dialer ------------------------------------------------------------
const campaign = await call("POST", "/dialer", {
  name: "Smoke test campaign",
  sourceModule: "leads",
  limit: 3,
});
check("dialer campaign create", campaign, (j) => (j.data?.total ?? 0) > 0);
const campaignId = campaign.json?.data?.id;

if (campaignId) {
  const next = await call("GET", `/dialer/${campaignId}/next`);
  check("dialer next contact", next, (j) => Boolean(j.data?.contact?.id));
  const contactId = next.json?.data?.contact?.id;
  if (contactId) {
    const outcome = await call("POST", `/dialer/${campaignId}/contacts/${contactId}/outcome`, {
      status: "connected",
      outcome: "Interested",
      durationMinutes: 4,
    });
    check("dialer outcome", outcome, (j) => j.data?.contact?.status === "connected");
  }
  const live = await call("GET", `/dialer/${campaignId}/live`);
  check("dialer live", live, (j) => j.data?.counts?.connected >= 1);
  await call("DELETE", `/dialer/${campaignId}`);
}

// 4. Location tracking ------------------------------------------------------
const ping = await call("POST", "/location/ping", {
  latitude: 28.6139,
  longitude: 77.209,
  accuracyM: 12,
  battery: 88,
  status: "On field",
  address: "Connaught Place, New Delhi",
});
check("location ping", ping, (j) => typeof j.data?.latitude === "number");

const mine = await call("GET", "/location/me?limit=5");
check("location history", mine, (j) => Array.isArray(j.data));

const liveMap = await call("GET", "/location/live");
check("location live", liveMap, (j) => Array.isArray(j.data));

// 5. Academy ----------------------------------------------------------------
const course = await call("POST", "/academy/courses", {
  title: "Smoke test course",
  category: "Leads",
  durationMinutes: 6,
  chapters: ["Intro", "Capture", "Follow up"],
});
check("academy course create", course, (j) => Boolean(j.data?.id));
const courseId = course.json?.data?.id;
if (courseId) {
  const progress = await call("PUT", `/academy/progress/${courseId}`, { percent: 60 });
  check("academy progress", progress, (j) => j.data?.percent === 60);
  const list = await call("GET", "/academy/courses");
  check("academy list", list, (j) => j.data?.items?.some((item) => item.id === courseId));
  await call("DELETE", `/academy/courses/${courseId}`);
}

// 6. Chatbot flows ----------------------------------------------------------
const flow = await call("POST", "/bot-flows", {
  name: "Smoke test flow",
  trigger: "smoketest, hello",
  steps: [
    { id: "s1", type: "message", text: "Hi! How can we help?", next: "s2" },
    { id: "s2", type: "question", text: "Which destination?", options: ["Goa", "Manali"], next: null },
  ],
});
check("bot flow create", flow, (j) => j.data?.steps?.length === 2);
const flowId = flow.json?.data?.id;
if (flowId) {
  const match = await call("GET", "/bot-flows/match?text=hello%20there&count=true");
  check("bot flow match", match, (j) => j.data?.flow?.id === flowId);
  await call("DELETE", `/bot-flows/${flowId}`);
}

// 7. Tool connections -------------------------------------------------------
const connect = await call("POST", "/tools/gmail/connect", {
  accountEmail: "sales@horizontravel.in",
  config: { fromName: "Horizon Travel" },
});
check("tool connect", connect, (j) => j.data?.connected === true);

const toolTest = await call("POST", "/tools/gmail/test");
check("tool test", toolTest, (j) => typeof j.data?.ok === "boolean");

const disconnect = await call("DELETE", "/tools/gmail");
check("tool disconnect", disconnect, (j) => j.data?.connected === false);

// 8. Editable statuses ------------------------------------------------------
const statusesBefore = await call("GET", "/organizations/current/module-statuses");
check("statuses read", statusesBefore, (j) => Array.isArray(j.data?.modules));

const statusWrite = await call("PUT", "/organizations/current/module-statuses", {
  statuses: { leads: ["Fresh", "Call Back", "Interested", "Quotation Sent", "Converted", "Lost"] },
});
check("statuses write", statusWrite, (j) => j.data?.statuses?.leads?.includes("Call Back"));

// 9. Record with stage / pax + custom status + line items + stats ----------
const record = await call("POST", "/workspace/leads/records", {
  name: "Smoke Test Lead",
  phone: "+91 9000000001",
  email: "smoke.test.lead@example.com",
  destination: "Manali",
  status: "Call Back",
  stage: "Hot",
  pax: 4,
  amount: 0,
  source: "Website",
});
check("record create (stage/pax/custom status)", record, (j) => j.data?.stage === "Hot" && j.data?.pax === 4);
const recordId = record.json?.data?.id;

if (recordId) {
  const stat = await call("GET", `/workspace/leads/records/${recordId}/stats`);
  check("record stats", stat, (j) => typeof j.data?.calls?.total === "number");

  const item = await call("POST", `/workspace/quotations/records/${recordId}/line-items`, {
    kind: "item",
    description: "Hotel 3N",
    quantity: 3,
    rate: 4500,
    taxRate: 5,
  });
  results.push({ name: "line item on wrong module is rejected", status: item.status, ok: item.status >= 400 });
  if (!item.ok) console.log("note: line item rejected as expected (record is a lead)");

  // A real quotation to hold the breakdown
  const quote = await call("POST", "/workspace/quotations/records", {
    name: "Smoke Test Quotation",
    status: "Draft",
    amount: 0,
    pax: 4,
    stage: "Warm",
  });
  const quoteId = quote.json?.data?.id;
  check("quotation create", quote, (j) => Boolean(j.data?.id));
  if (quoteId) {
    const bulk = await call("PUT", `/workspace/quotations/records/${quoteId}/line-items`, {
      items: [
        { kind: "item", description: "Hotel 3N", quantity: 3, rate: 4500, taxRate: 5 },
        { kind: "item", description: "Cab", quantity: 1, rate: 6000, taxRate: 5 },
        { kind: "inclusion", description: "Daily breakfast", quantity: 0, rate: 0, taxRate: 0 },
      ],
    });
    check("line items bulk save", bulk, (j) => j.data?.items?.length === 3);
    // 3 × 4500 + 5% = 14175, 1 × 6000 + 5% = 6300 → 20475
    check("line items total", bulk, (j) => j.data?.recordAmount === 20475);
    const breakdown = await call("GET", `/workspace/quotations/records/${quoteId}/line-items`);
    check("line items read", breakdown, (j) => j.data?.totals?.total === 20475);
    await call("DELETE", `/workspace/quotations/records/${quoteId}`);
  }
  await call("DELETE", `/workspace/leads/records/${recordId}`);
}

// Restore the shipped lead statuses so the demo data stays familiar.
await call("PUT", "/organizations/current/module-statuses", { statuses: { leads: [] } });

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
for (const row of results) console.log(`${row.ok ? "PASS" : "FAIL"}  ${row.name} (${row.status})`);
process.exit(failed.length > 0 ? 1 : 0);
