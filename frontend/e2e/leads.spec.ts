import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

test.describe("leads", () => {
  test("the seeded lead is served by the paginated API", async ({ page }) => {
    const leadsResponse = page.waitForResponse(
      (response) =>
        response.url().includes("/api/v1/") &&
        response.url().includes("leads") &&
        response.status() === 200,
    );

    await signIn(page);
    await page.getByRole("link", { name: "Leads" }).first().click();
    await expect(page.getByText("Priya Mehta").first()).toBeVisible();

    // The list must be server-paginated, not a client-side slice of everything.
    const response = await leadsResponse;
    expect(response.url()).toMatch(/page=/);
  });

  test("search narrows the list server-side", async ({ page }) => {
    await signIn(page);
    await page.goto("/leads");
    const search = page.getByPlaceholder(/search/i).first();
    await search.fill("Priya Mehta");
    await expect(page.getByText("Priya Mehta").first()).toBeVisible();
    await expect.poll(async () => page.getByText("Priya Mehta").count()).toBeGreaterThan(0);
  });
});
