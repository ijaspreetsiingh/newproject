import { expect, test } from "@playwright/test";

import { E2E_ORG_SLUG, signIn } from "./helpers";

test.describe("website builder", () => {
  test("creates a template page, publishes it and renders it publicly", async ({ page }) => {
    const name = `E2E Landing ${Date.now()}`;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

    await signIn(page);
    await page.goto("/workflows");
    await page.getByRole("button", { name: "Website builder", exact: true }).click();
    await page.getByRole("button", { name: /new landing page/i }).click();

    const dialog = page.getByText("New landing page").first();
    await expect(dialog).toBeVisible();
    await page.getByPlaceholder("Goa summer campaign").fill(name);
    await page.getByRole("button", { name: /Horizon/ }).click();
    await page.getByRole("button", { name: /Customer template — simple/i }).click();

    await expect(page.getByText("4. Publish")).toBeVisible();
    await page.getByRole("button", { name: /Save & publish/i }).click();
    await expect(page.getByText("Page live hai")).toBeVisible();

    // The saved page is public: no session required to read it.
    const publicPage = await page.context().newPage();
    await publicPage.goto(`/w/${E2E_ORG_SLUG}/${slug}`);
    await expect(publicPage.getByText("E2E Test Travel Agency").first()).toBeVisible();
    await expect(publicPage.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await publicPage.close();

    // Leave the workspace as it was found: the page is test data.
    await page.getByRole("button", { name: /^Unpublish$/ }).click();
    await expect(page.getByText("Page draft me hai")).toBeVisible();
  });
});
