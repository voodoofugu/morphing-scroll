import { expect, test } from "@playwright/test";

test("imperative commands reach virtual objects and release the handle", async ({ page }) => {
  await page.goto("./commands.html");
  const viewport = page.locator(".ms-viewport");
  await expect.poll(() => page.evaluate(() => Boolean((window as any).scrollHandle.current))).toBe(true);

  await page.evaluate(() => (window as any).scrollHandle.current.scrollToObject("row-80", { duration: 0 }));
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBe(3950);
  await expect(page.locator('.ms-object-box[ms-child="80"]')).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).renderedKeys.at(-1))).toContain("row-80");
  await page.evaluate(() => (window as any).scrollHandle.current.moveFocus("bottom", { duration: 0 }));
  await expect(page.locator('.ms-object-box[ms-child="80"]')).toBeFocused();
  await page.evaluate(() => (window as any).scrollHandle.current.moveFocus("bottom", { duration: 0 }));
  await expect(page.locator('.ms-object-box[ms-child="81"]')).toBeFocused();

  await page.evaluate(() => (window as any).scrollHandle.current.pan({ y: 30 }, { duration: 0 }));
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBe(3980);
  await page.evaluate(() => (window as any).scrollHandle.current.scrollTo("end", { duration: 0 }));
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBe(4890);
  await page.evaluate(() => (window as any).scrollHandle.current.step("top", { reason: "gamepad" }));
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBeLessThan(4890);
  await expect.poll(() => page.evaluate(() => (window as any).navigation.at(-1))).toBe("gamepad:y:49->48");

  await page.evaluate(() => (window as any).disposeScroll());
  expect(await page.evaluate(() => (window as any).scrollHandle.current)).toBeNull();
});
