import { expect, test } from "@playwright/test";

test("keeps measured keyed objects and their sizes through a store reorder", async ({ page }) => {
  await page.goto("./variable-live.html");
  const viewport = page.locator(".ms-viewport");
  const wrapper = page.locator(".ms-objects-wrapper");
  const rows = page.locator(".ms-object-box");
  await expect.poll(() => wrapper.evaluate((element) => element.getBoundingClientRect().height)).toBe(290);
  await viewport.evaluate((element) => { element.scrollTop = 180; });
  await expect(rows).toHaveCount(4);
  await expect.poll(() => wrapper.evaluate((element) => element.getBoundingClientRect().height)).toBe(340);
  const third = rows.filter({ hasText: "c" });
  const thirdNode = await third.elementHandle();

  await page.locator("#move-third").click();
  await expect(rows).toHaveText(["c", "a", "b", "d"]);
  expect(await rows.first().evaluate((element, previous) => element === previous, thirdNode)).toBe(true);
  await expect(rows.first()).toHaveAttribute("ms-child", "1");
  await expect.poll(() => rows.nth(1).evaluate((element) => element.style.transform)).toBe("translate(0px, 70px)");
  await expect.poll(() => wrapper.evaluate((element) => element.getBoundingClientRect().height)).toBe(340);

  await page.locator("#grow-first").click();
  await expect.poll(() => wrapper.evaluate((element) => element.getBoundingClientRect().height)).toBe(380);
  await expect(viewport).toHaveJSProperty("scrollTop", 220);
  await expect.poll(() => rows.nth(1).evaluate((element) => element.style.transform)).toBe("translate(0px, 110px)");
});

test("keeps overlapping measured store objects in a virtual window", async ({ page }) => {
  await page.goto("./variable-live.html?virtual");
  const viewport = page.locator(".ms-viewport");
  const rows = page.locator(".ms-object-box");
  await expect(rows).toHaveCount(2);
  await viewport.evaluate((element) => { element.scrollTop = 180; });
  await expect.poll(() => page.locator(".ms-objects-wrapper").evaluate((element) => element.getBoundingClientRect().height)).toBe(340);
  const last = rows.filter({ hasText: "d" });
  await expect(last).toBeVisible();
  const lastNode = await last.elementHandle();

  await page.locator("#move-third").click();
  await expect(last).toBeVisible();
  expect(await last.evaluate((element, previous) => element === previous, lastNode)).toBe(true);
  await expect(last).toHaveAttribute("ms-child", "4");
});
