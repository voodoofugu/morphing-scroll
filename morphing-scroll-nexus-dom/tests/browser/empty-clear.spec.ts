import { expect, test } from "@playwright/test";

test("removes empty virtual objects and closes their layout gaps", async ({ page }) => {
  await page.goto("./empty-clear.html");
  const rows = page.locator(".ms-object-box");
  const viewport = page.locator(".ms-viewport");
  await expect(rows).toHaveText(["Box 0", "Box 1"]);
  await expect(page.locator(".ms-objects-wrapper")).toHaveAttribute("role", "list");
  await expect(rows.first()).toHaveAttribute("role", "listitem");
  await expect(rows.first()).toHaveAttribute("aria-setsize", "9");
  await expect(rows.first()).toHaveAttribute("aria-posinset", "1");
  await expect(page.locator(".ms-objects-wrapper")).toHaveCSS("height", "440px");
  await expect(rows.first()).toHaveAttribute("ms-child", "1");
  await expect(rows.nth(1)).toHaveAttribute("ms-child", "2");
  await expect.poll(() => page.evaluate(() => (window as any).clearKeys.at(-1))).toEqual(["box-0", "box-1"]);
  const mounts = await page.evaluate(() => (window as any).getClearMounts());

  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as any).getClearMounts())).toBe(mounts);
  await page.evaluate(() => (window as any).clearHandle.current.scrollToObject("box-7", { duration: 0 }));
  await expect(rows.last()).toHaveText("Box 7");
  await expect(page.locator(".ms-objects-wrapper")).toHaveCSS("height", "390px");
  await expect(rows.last()).toHaveAttribute("aria-setsize", "8");
  await expect(rows.last()).toHaveAttribute("aria-posinset", "8");
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBe(290);
  expect(await page.evaluate(() => (window as any).getClearMounts())).toBeGreaterThanOrEqual(mounts);
});

test("clears all empty objects without a render window", async ({ page }) => {
  await page.goto("./empty-clear.html?plain");
  const rows = page.locator(".ms-object-box");
  await expect(rows).toHaveCount(8);
  await expect(page.locator(".ms-objects-wrapper")).not.toHaveAttribute("role", "list");
  await expect(page.locator(".ms-objects-wrapper")).toHaveCSS("height", "390px");
  await expect(rows).toHaveText(Array.from({ length: 8 }, (_, index) => `Box ${index}`));
  await expect.poll(() => page.evaluate(() => (window as any).clearKeys.at(-1))).toEqual(
    Array.from({ length: 8 }, (_, index) => `box-${index}`),
  );
});
