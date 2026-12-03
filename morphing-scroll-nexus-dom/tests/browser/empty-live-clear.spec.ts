import { expect, test } from "@playwright/test";

test("clears empty live rows and keeps keyed survivors through reorder", async ({ page }) => {
  await page.goto("./empty-live-clear.html");
  const rows = page.locator(".ms-object-box");
  await expect(rows).toHaveText(["a", "b"]);
  await expect(rows.first()).toHaveAttribute("aria-setsize", "4");
  await expect(page.locator(".ms-objects-wrapper")).toHaveCSS("height", "190px");
  const a = await rows.first().elementHandle();
  await page.locator("#move").click();
  await expect(rows).toHaveText(["d", "a"]);
  expect(await rows.nth(1).evaluate((element, previous) => element === previous, a)).toBe(true);
  await expect(rows.nth(1)).toHaveAttribute("ms-child", "2");
  await expect(rows.nth(1)).toHaveAttribute("aria-posinset", "2");
  await page.evaluate(() => (window as any).liveClearHandle.current.scrollToObject("c", { duration: 0 }));
  await expect(rows.last()).toHaveText("c");
  await page.locator("#append").click();
  await expect(page.locator(".ms-objects-wrapper")).toHaveCSS("height", "240px");
  await expect(rows.first()).toHaveAttribute("aria-setsize", "5");
  await page.locator("#remove").click();
  await expect(page.locator(".ms-objects-wrapper")).toHaveCSS("height", "190px");
  await expect.poll(() => page.evaluate(() => (window as any).liveClearRendered.at(-1))).not.toContain("empty-a");
});
