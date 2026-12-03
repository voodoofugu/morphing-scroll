import { expect, test } from "@playwright/test";

test("opens at the end and follows growth only while the reader stays there", async ({ page }) => {
  await page.goto("./end.html");
  const viewports = page.locator(".ms-viewport");
  const initial = viewports.nth(0);
  const horizontal = viewports.nth(1);
  const slider = viewports.nth(2);
  const measured = viewports.nth(3);
  const live = viewports.nth(4);
  const openingOnly = viewports.nth(5);
  const delayed = viewports.nth(6);
  await expect.poll(() => initial.evaluate((element) => element.scrollTop)).toBe(80);
  await expect.poll(() => horizontal.evaluate((element) => element.scrollLeft)).toBe(80);
  await expect.poll(() => slider.evaluate((element) => element.scrollLeft)).toBe(160);
  await expect.poll(() => live.evaluate((element) => element.scrollTop)).toBe(80);
  await expect.poll(() => openingOnly.evaluate((element) => element.scrollTop)).toBe(80);
  await expect.poll(() => measured.evaluate((element) => element.scrollTop)).toBe(100);

  await page.locator("#growing-row").evaluate((element) => { (element as HTMLElement).style.height = "100px"; });
  await expect.poll(() => measured.evaluate((element) => element.scrollTop)).toBe(140);

  await page.locator("#append-delayed").click({ clickCount: 3 });
  await expect.poll(() => delayed.evaluate((element) => element.scrollTop)).toBe(40);
  await page.locator("#append-delayed").click();
  await expect.poll(() => delayed.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(80);
  expect(await delayed.evaluate((element) => element.scrollTop)).toBe(40);

  await page.locator("#append").click();
  await expect.poll(() => live.evaluate((element) => element.scrollTop)).toBe(120);
  expect(await openingOnly.evaluate((element) => element.scrollTop)).toBe(80);

  await live.evaluate((element) => { element.scrollTop = 30; });
  await expect.poll(() => live.evaluate((element) => element.scrollTop)).toBe(30);
  await page.locator("#append").click();
  await expect.poll(() => live.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(160);
  expect(await live.evaluate((element) => element.scrollTop)).toBe(30);

  await live.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  await expect.poll(() => live.evaluate((element) => element.scrollTop)).toBe(160);
  await page.locator("#append").click();
  await expect.poll(() => live.evaluate((element) => element.scrollTop)).toBe(200);
});
