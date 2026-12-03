import { expect, test } from "@playwright/test";

test("uses default and configured pan steps, and lets text inputs own arrows", async ({ page }) => {
  await page.goto("./keys.html");
  const defaultView = page.locator("#default .ms-viewport");
  await defaultView.focus();
  await page.keyboard.press("ArrowDown");
  await expect(defaultView).toHaveJSProperty("scrollTop", 40);

  const pan = page.locator("#pan .ms-viewport");
  await pan.focus();
  await page.keyboard.press("ArrowDown");
  await expect(pan).toHaveJSProperty("scrollTop", 65);
  await page.locator("#pan input").focus();
  const before = await pan.evaluate((element) => element.scrollTop);
  await page.keyboard.press("ArrowDown");
  await expect(pan).toHaveJSProperty("scrollTop", before);
});

test("supports page steps and geometric focus from arrow keys", async ({ page }) => {
  await page.goto("./keys.html");
  const step = page.locator("#step .ms-viewport");
  await step.focus();
  await page.keyboard.press("ArrowDown");
  await expect(step).toHaveJSProperty("scrollTop", 100);

  const slider = page.locator("#slider .ms-viewport");
  await slider.focus();
  await page.keyboard.press("ArrowDown");
  await expect(slider).toHaveJSProperty("scrollTop", 100);

  const focus = page.locator("#focus .ms-viewport");
  await focus.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator('#focus .ms-object-box[ms-child="1"]')).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator('#focus .ms-object-box[ms-child="2"]')).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator('#focus .ms-object-box[ms-child="4"]')).toBeFocused();
});
