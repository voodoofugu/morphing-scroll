import { expect, test } from "@playwright/test";

test("hands a vertical wheel back to the outer page after the rail's burst ends", async ({ page }) => {
  await page.goto("./nested.html");
  const outer = page.locator(".ms-viewport").first();
  const inner = page.locator(".ms-viewport").last();
  await inner.hover();
  await page.mouse.wheel(0, 100);
  await expect.poll(() => inner.evaluate((element) => element.scrollLeft)).toBe(100);
  await expect(outer).toHaveJSProperty("scrollTop", 0);

  await inner.evaluate((element) => { element.scrollLeft = element.scrollWidth - element.clientWidth; });
  await page.mouse.wheel(0, 100);
  await expect(outer).toHaveJSProperty("scrollTop", 0);
  await page.waitForTimeout(220);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => outer.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
});
