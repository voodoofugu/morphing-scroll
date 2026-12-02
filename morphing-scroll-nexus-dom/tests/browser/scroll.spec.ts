import { expect, test } from "@playwright/test";

test("scrolls both axes and places objects at the shared layout stops", async ({ page }) => {
  await page.goto("./index.html");
  const scrolls = page.locator("[morph-scroll]");
  await expect(scrolls).toHaveCount(3);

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

test("mounts only the visible virtual objects in a real scroll viewport", async ({ page }) => {
  await page.goto("./index.html");
  const scroll = page.locator("[morph-scroll]").nth(2);
  const viewport = scroll.locator(".ms-viewport");
  const rows = scroll.locator(".ms-object-box");
  await expect(rows).toHaveCount(2);
  const first = await rows.first().elementHandle();

  await viewport.evaluate((element) => { element.scrollTop = 25; });
  await expect(rows).toHaveCount(3);
  expect(await rows.first().evaluate((element, previous) => element === previous, first)).toBe(true);

  await viewport.evaluate((element) => { element.scrollTop = 500; });
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toHaveAttribute("ms-child", "11");
  await expect(scroll.locator(".ms-objects-wrapper")).toHaveCSS("height", "49990px");
});
