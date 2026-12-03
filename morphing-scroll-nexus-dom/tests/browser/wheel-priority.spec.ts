import { expect, test } from "@playwright/test";

test("lets a native nested overflow use the wheel before a horizontal rail", async ({ page }) => {
  await page.goto("./wheel-priority.html");
  const native = page.locator("#native-scroll");
  const rail = page.locator("#nested .ms-viewport").last();
  await native.hover();
  await page.mouse.wheel(0, 80);
  await expect.poll(() => native.evaluate((element) => element.scrollTop)).toBe(80);
  await expect(rail).toHaveJSProperty("scrollLeft", 0);
  await native.evaluate((element) => { element.scrollTop = element.scrollHeight - element.clientHeight; });
  await page.mouse.wheel(0, 80);
  await expect.poll(() => rail.evaluate((element) => element.scrollLeft)).toBe(80);
});

test("disabled wheel leaves the scroll available to commands but not wheel input", async ({ page }) => {
  await page.goto("./wheel-priority.html");
  const viewport = page.locator("#disabled .ms-viewport");
  await viewport.hover();
  await page.mouse.wheel(0, 80);
  await expect(viewport).toHaveJSProperty("scrollTop", 0);
  await viewport.evaluate((element) => { element.scrollTop = 120; });
  await expect(viewport).toHaveJSProperty("scrollTop", 120);
});
