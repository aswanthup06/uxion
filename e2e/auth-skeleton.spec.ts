import { test, expect } from "@playwright/test";

test.describe("Logged-out Auth Skeleton Flash Regression", () => {
  test("home page never shows a profile avatar skeleton when logged out (desktop)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.addInitScript(() => {
      const seenVisibleAuthedSkeletons: string[] = [];
      (window as unknown as { __seenAuthedSkeletons: string[] }).__seenAuthedSkeletons =
        seenVisibleAuthedSkeletons;

      const checkVisibleAuthed = () => {
        const nodes = document.querySelectorAll(".zw-auth-authed");
        nodes.forEach((node) => {
          const el = node as HTMLElement;
          const style = window.getComputedStyle(el);
          if (style.display !== "none" && style.visibility !== "hidden" && el.offsetWidth > 0) {
            seenVisibleAuthedSkeletons.push(el.className);
          }
        });
      };

      const observer = new MutationObserver(checkVisibleAuthed);
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
      });
      document.addEventListener("DOMContentLoaded", checkVisibleAuthed);
    });

    await page.goto("/", { waitUntil: "networkidle" });

    const zwAuth = await page.evaluate(() => document.documentElement.dataset.zwAuth);
    expect(zwAuth).toBe("out");

    const seenSkeletons = await page.evaluate(
      () => (window as unknown as { __seenAuthedSkeletons: string[] }).__seenAuthedSkeletons
    );
    expect(seenSkeletons).toEqual([]);

    await expect(
      page.locator("header a", { hasText: "Sign in" }).first()
    ).toBeVisible();
  });

  test("home page never shows auth skeleton in BottomNavbar when logged out (mobile)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    await page.addInitScript(() => {
      const seenVisibleAuthed: string[] = [];
      (window as unknown as { __seenMobileAuthed: string[] }).__seenMobileAuthed =
        seenVisibleAuthed;

      const check = () => {
        document.querySelectorAll(".zw-auth-authed").forEach((node) => {
          const el = node as HTMLElement;
          const style = window.getComputedStyle(el);
          if (style.display !== "none" && el.offsetWidth > 0) {
            seenVisibleAuthed.push(el.className);
          }
        });
      };

      const observer = new MutationObserver(check);
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
      });
    });

    await page.goto("/", { waitUntil: "networkidle" });

    const seen = await page.evaluate(
      () => (window as unknown as { __seenMobileAuthed: string[] }).__seenMobileAuthed
    );
    expect(seen).toEqual([]);
    await expect(page.locator('nav a[href="/login"]', { hasText: "Sign In" })).toBeVisible();
  });

  test("/profile shows sign-in prompt instead of infinite skeleton when logged out", async ({
    page,
  }) => {
    await page.goto("/profile", { waitUntil: "networkidle" });
    await expect(page.getByText(/Sign in to view your profile/i)).toBeVisible({
      timeout: 10_000,
    });
  });
});
