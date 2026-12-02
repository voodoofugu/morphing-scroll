import { expect, test } from "@playwright/test";

test("scrolls both axes and places objects at the shared layout stops", async ({ page }) => {
  await page.goto("./index.html");
  const scrolls = page.locator("[morph-scroll]");
  await expect(scrolls).toHaveCount(2);

  const vertical = scrolls.nth(0).locator(".ms-viewport");
  const horizontal = scrolls.nth(1).locator(".ms-viewport");
  const verticalBox = scrolls.nth(0).locator(".ms-object-box").nth(2);
  const firstBox = scrolls.nth(0).locator(".ms-object-box").first();
  const distance = await verticalBox.evaluate(
    (box, first) => box.getBoundingClientRect().top - first!.getBoundingClientRect().top,
    await firstBox.elementHandle(),
  );
  expect(distance).toBe(100);

  await vertical.evaluate((element) => { element.scrollTop = 30; });
  await expect.poll(() => vertical.evaluate((element) => element.scrollTop)).toBe(30);
  expect(await horizontal.evaluate((element) => element.scrollLeft)).toBe(0);

  await horizontal.dispatchEvent("wheel", { deltaY: 25, deltaX: 0 });
  await expect.poll(() => horizontal.evaluate((element) => element.scrollLeft)).toBe(25);
});
