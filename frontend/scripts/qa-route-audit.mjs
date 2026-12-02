/**
 * Route audit: signs in with a real workspace account and walks every CRM
 * route in a headless Chromium, recording console errors, uncaught page
 * errors and failed API responses per route.
 *
 * Usage: node scripts/qa-route-audit.mjs [baseUrl]
 * Output: .aat/route-audit.json  (and a human summary on stdout)
 */
import { chromium } from "playwright";
import { writeFile, mkdir } from "node:fs/promises";

const BASE = process.argv[2] || "http://localhost:8080";
const EMAIL = "ijaspreetsiingh@gmail.com";
const PASSWORD = "Ijaspreet@121#";

const ROUTES = [
  "/", "/leads", "/contacts", "/companies", "/follow-ups", "/meetings",
  "/deadlines", "/calendar", "/tasks", "/cold-data", "/autodialer",
  "/lost-leads", "/reports", "/reports/lead", "/reports/sales",
  "/reports/call", "/reports/booking", "/reports/voucher",
  "/reports/invoice", "/reports/customer", "/reports/supplier",
  "/reports/operations", "/reports/marketing", "/reports/staff",
  "/reports/charts", "/bookings", "/quotations", "/itineraries",
  "/packages", "/invoices", "/vouchers", "/live-operations",
  "/mailbox", "/email-marketing", "/integrations", "/settings",
  "/profile", "/notifications", "/builder", "/tags", "/help",
];

const ignore = (text) =>
  /react-devtools|Download the React DevTools|tanstack-router|will not be code-split|\[vite\]|sourcemap|Failed to load resource: the server responded with a status of 401/i.test(
    text,
  );

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

const results = [];
let current = null;
const failedApi = new Map();

page.on("console", (msg) => {
  const text = msg.text();
  if (msg.type() !== "error" && msg.type() !== "warning") return;
  if (ignore(text)) return;
  if (current) current.console.push(`${msg.type()}: ${text}`.slice(0, 400));
});
page.on("pageerror", (err) => {
  if (current) current.pageErrors.push(String(err.message).slice(0, 400));
});
page.on("response", (res) => {
  const status = res.status();
  if (status < 400) return;
  const url = res.url();
  if (!url.includes("/api/")) return;
  if (url.endsWith("/auth/me") && status === 401) return;
  const key = `${status} ${url.replace(BASE, "")}`;
  failedApi.set(key, (failedApi.get(key) || 0) + 1);
  if (current) current.failedApi.push(key);
});

// ---- sign in -------------------------------------------------------------
let loginStatus = null;
page.on("response", async (res) => {
  if (!res.url().includes("/auth/login")) return;
  loginStatus = res.status();
  try {
    console.log(`   [auth/login] ${res.status()} ${(await res.text()).slice(0, 300)}`);
  } catch {}
});

await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.waitForSelector("#email", { state: "visible" });
await page.waitForTimeout(1500);
await page.fill("#email", EMAIL);
await page.fill("#password", PASSWORD);
await page.click("button[type=submit]");
await page.waitForTimeout(9000);
const signedIn = await page.evaluate(() =>
  document.body.innerText.includes("loaded from your workspace"),
);
console.log(`login: status=${loginStatus} signedIn=${signedIn} url=${page.url()}`);
if (!signedIn) {
  console.log("   body:", (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").slice(0, 400));
}

// ---- walk every route ----------------------------------------------------
for (const route of ROUTES) {
  current = { route, console: [], pageErrors: [], failedApi: [] };
  let status = "ok";
  try {
    const startedAt = Date.now();
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 45000 });
    // First pixel of real content: either the workspace skeleton or page text.
    let firstContentMs = null;
    for (let i = 0; i < 60; i += 1) {
      const ready = await page
        .evaluate(() => {
          const busy = document.querySelector('[role="status"][aria-busy="true"]');
          return Boolean(busy) || document.body.innerText.trim().length > 60;
        })
        .catch(() => false);
      if (ready) {
        firstContentMs = Date.now() - startedAt;
        break;
      }
      await page.waitForTimeout(100);
    }
    current.firstContentMs = firstContentMs;
    await page.waitForTimeout(2500);
    const info = await page.evaluate(() => ({
      url: location.pathname,
      text: document.body.innerText,
      len: document.body.innerText.trim().length,
    }));
    current.finalUrl = info.url;
    current.textLength = info.len;
    if (info.url !== route) status = `redirected->${info.url}`;
    if (/This page didn't load|Something went wrong on our end/i.test(info.text)) status = "error-boundary";
    if (info.len < 220 && status === "ok") status = "empty-render";
    current.excerpt = info.text.replace(/\s+/g, " ").slice(0, 180);
    if (current.pageErrors.length) status = status === "ok" ? "page-error" : status;
  } catch (error) {
    status = `load-failed: ${String(error.message).split("\n")[0].slice(0, 160)}`;
  }
  current.status = status;
  results.push(current);
  process.stdout.write(`${status === "ok" ? "OK  " : "FAIL"} ${route} ${status === "ok" ? "" : "— " + status}\n`);
}

await browser.close();

const summary = {
  base: BASE,
  signedIn,
  generatedAt: new Date().toISOString(),
  total: results.length,
  failing: results.filter((r) => r.status !== "ok").length,
  byStatus: results.reduce((acc, r) => {
    const k = r.status.startsWith("load-failed") ? "load-failed" : r.status;
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {}),
  failedApi: [...failedApi.entries()].sort((a, b) => b[1] - a[1]).map(([key, count]) => ({ key, count })),
  routes: results.map((r) => ({
    route: r.route,
    status: r.status,
    firstContentMs: r.firstContentMs,
    finalUrl: r.finalUrl,
    textLength: r.textLength,
    console: r.console.slice(0, 6),
    pageErrors: r.pageErrors.slice(0, 4),
    failedApi: [...new Set(r.failedApi)].slice(0, 8),
    excerpt: r.excerpt,
  })),
};

const outPath = new URL("../../.aat/route-audit.json", import.meta.url);
await mkdir(new URL("../../.aat/", import.meta.url), { recursive: true });
await writeFile(outPath, JSON.stringify(summary, null, 2));
console.log("\n=== SUMMARY ===");
console.log(`signedIn=${signedIn} routes=${summary.total} failing=${summary.failing}`);
console.log(JSON.stringify(summary.byStatus, null, 2));
const timings = summary.routes.map((r) => r.firstContentMs).filter((v) => typeof v === "number");
if (timings.length) {
  const sorted = [...timings].sort((a, b) => a - b);
  console.log(
    `first content: median ${sorted[Math.floor(sorted.length / 2)]}ms, worst ${sorted[sorted.length - 1]}ms`,
  );
}
console.log("top failed API calls:");
for (const item of summary.failedApi.slice(0, 25)) console.log(`  ${item.count}x ${item.key}`);
