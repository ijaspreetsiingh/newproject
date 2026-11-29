import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

test.describe("authentication", () => {
  test("a signed-out visitor is kept out of the CRM", async ({ page }) => {
    await page.goto("/leads");
    await expect(page).not.toHaveURL(/\/leads/);
    await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
  });

  test("signing in reaches the dashboard", async ({ page }) => {
    await signIn(page);
    await expect(page.getByRole("link", { name: "Dashboard" }).first()).toBeVisible();
  });
});
