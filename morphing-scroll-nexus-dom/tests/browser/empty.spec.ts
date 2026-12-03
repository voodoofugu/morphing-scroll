import { expect, test } from "@playwright/test";

test("shows and clears the named empty fallback without moving fixed objects", async ({ page }) => {
  await page.goto("./empty.html");
  const rows = page.locator("#static .ms-object-box");
  const empty = rows.first().locator(".ms-empty-fallback");
  await expect(empty).toBeVisible();
  await expect(empty).toHaveText("Empty static");
  await expect(rows.nth(1)).toContainText("Filled");
  await expect(rows.nth(1).locator(".ms-empty-fallback")).toBeHidden();
  const before = await rows.nth(1).evaluate((element) => element.getBoundingClientRect().top);
  await page.locator("#toggle-static").click();
  await expect(rows.first()).toContainText("Static ready");
  await expect(empty).toBeHidden();
  expect(await rows.nth(1).evaluate((element) => element.getBoundingClientRect().top)).toBe(before);
  await page.locator("#toggle-static").click();
  await expect(empty).toBeVisible();
});

test("tracks a live item that changes from empty to content", async ({ page }) => {
  await page.goto("./empty.html");
  const row = page.locator("#live .ms-object-box");
  await expect(row.locator(".ms-empty-fallback")).toBeVisible();
  await page.locator("#toggle-live").click();
  await expect(row).toContainText("Live ready");
  await expect(row.locator(".ms-empty-fallback")).toBeHidden();
  await page.locator("#toggle-live").click();
  await expect(row.locator(".ms-empty-fallback")).toBeVisible();
});
