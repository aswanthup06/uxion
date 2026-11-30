import { test, expect } from "@playwright/test";

const PUBLIC_ROUTES = [
  "/",
  "/jobs",
  "/post-job",
  "/posting-guide",
  "/communities",
  "/login",
  "/about",
  "/contact",
  "/resume-builder",
  "/referral",
  "/profile",
  "/my-jobs",
];

test.describe("Application Smoke & Navigation", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`loads ${route} without server errors or uncaught exceptions`, async ({ page }) => {
      const pageErrors: string[] = [];
      const serverErrors: string[] = [];

      page.on("pageerror", (err) => {
        pageErrors.push(err.message);
      });

      page.on("response", (res) => {
        if (res.status() >= 500) {
          serverErrors.push(`${res.status()} ${res.url()}`);
        }
      });

      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.status()).toBeLessThan(500);
      await expect(page.locator("body")).toBeVisible();

      expect(serverErrors, `5xx responses on ${route}`).toEqual([]);
      expect(pageErrors, `Uncaught page errors on ${route}`).toEqual([]);
    });
  }

  test("browses /jobs and opens a job detail page", async ({ page }) => {
    await page.goto("/jobs", { waitUntil: "networkidle" });
    const jobLink = page.locator('a[href^="/jobs/JOB"]').first();
    await expect(jobLink).toBeVisible({ timeout: 15_000 });

    await jobLink.click();
    await page.waitForURL(/\/jobs\/JOB\d+/i, { timeout: 15_000 });
    await expect(page.locator("h1").first()).toBeVisible();
  });
});
