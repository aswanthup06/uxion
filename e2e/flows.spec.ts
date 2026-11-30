import { test, expect } from "@playwright/test";

test.describe("Core User Flows & Security Checks", () => {
  test("searches jobs on /jobs and opens a job detail page", async ({ page }) => {
    await page.goto("/jobs", { waitUntil: "networkidle" });

    const searchInput = page
      .locator('input[type="search"], input[placeholder*="Search" i]')
      .first();
    await expect(searchInput).toBeVisible({ timeout: 15_000 });
    await searchInput.fill("Designer");

    // Ensure at least one matching job link is visible and navigable
    const firstJobLink = page.locator('a[href^="/jobs/JOB"]').first();
    await expect(firstJobLink).toBeVisible({ timeout: 15_000 });
    await firstJobLink.click();

    await page.waitForURL(/\/jobs\/JOB\d+/i, { timeout: 15_000 });
    await expect(page.locator("h1").first()).toBeVisible();
  });

  test("renders /post-job cleanly without 5xx or uncaught errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    const res = await page.goto("/post-job", { waitUntil: "domcontentloaded" });
    expect(res?.status()).toBeLessThan(500);
    await expect(page.locator("body")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("renders /resume-builder and allows typing into inputs", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    const res = await page.goto("/resume-builder", { waitUntil: "domcontentloaded" });
    expect(res?.status()).toBeLessThan(500);
    await expect(page.locator("body")).toBeVisible();

    const firstInput = page.locator("input[type='text']").first();
    if (await firstInput.isVisible().catch(() => false)) {
      await firstInput.fill("QA Test Candidate");
      await expect(firstInput).toHaveValue("QA Test Candidate");
    }

    expect(errors).toEqual([]);
  });

  test("protects admin APIs and draft listings from unauthenticated access", async ({ request }) => {
    const protectedEndpoints = [
      "/api/jobs?status=all",
      "/api/jobs?status=pending",
      "/api/admin/candidates",
      "/api/admin/unlocks",
    ];

    for (const endpoint of protectedEndpoints) {
      const res = await request.get(endpoint);
      expect(res.status(), `${endpoint} should require admin auth`).toBe(401);
    }
  });
});
