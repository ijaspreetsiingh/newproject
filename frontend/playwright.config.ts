import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests for the CRM.
 *
 * They expect a running API and frontend:
 *   backend : http://127.0.0.1:4000/api/v1  (npm run dev --prefix backend)
 *   frontend: http://127.0.0.1:8080        (bun run dev -- --port 8080)
 *
 * The suite signs in with the dedicated workspace created by
 * `npm run seed:e2e --prefix backend`; no real customer data is touched.
 */
const BASE_URL = process.env["E2E_BASE_URL"] ?? "http://127.0.0.1:8080";

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env["CI"]),
  retries: process.env["CI"] ? 1 : 0,
  reporter: process.env["CI"] ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "off",
    ...devices["Desktop Chrome"],
  },
});
