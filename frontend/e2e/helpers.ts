import { expect, type Page } from "@playwright/test";

/** Credentials of the isolated workspace created by `npm run seed:e2e`. */
export const E2E_EMAIL = process.env["E2E_EMAIL"] ?? "e2e@traveldesk.test";
export const E2E_PASSWORD = process.env["E2E_PASSWORD"] ?? "E2eTest@123";
export const E2E_ORG_SLUG = process.env["E2E_ORG_SLUG"] ?? "e2e-test-org";

/** Signs in through the real login form and waits for the CRM shell. */
export async function signIn(page: Page) {
  await page.goto("/login");
  await page.getByPlaceholder("you@agency.com").fill(E2E_EMAIL);
  await page.getByPlaceholder("Your password").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).not.toHaveURL(/\/login$/);
  await expect(page.getByRole("link", { name: "Dashboard" }).first()).toBeVisible();
}
