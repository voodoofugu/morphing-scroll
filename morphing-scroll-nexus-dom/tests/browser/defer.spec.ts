import { expect, test } from "@playwright/test";

test("defers new virtual content until scrolling stops", async ({ page }) => {
  await page.goto("./defer.html");
  const root = page.locator("#virtual");
  const viewport = root.locator(".ms-viewport");
  await expect(root.locator(".ms-object-box")).toHaveText(["Static 0", "Static 1"]);
  const first = await root.locator(".ms-object-box").first().elementHandle();
  const moving = await viewport.evaluate((element) => {
    element.scrollTop = 25;
    return new Promise<string[]>((resolve) => requestAnimationFrame(() =>
      resolve(Array.from(element.querySelectorAll(".ms-object-box"), (box) => box.textContent ?? ""))));
  });
  expect(moving).toEqual(["Static 0", "Static 1", "Loading"]);
  expect(await root.locator(".ms-object-box").first().evaluate((element, previous) => element === previous, first)).toBe(true);
  await expect(root.locator(".ms-object-box")).toHaveText(["Static 0", "Static 1", "Static 2"]);
});

test("waits to mount new lazy objects and live content", async ({ page }) => {
  await page.goto("./defer.html");
  const lazy = page.locator("#lazy .ms-viewport");
  const live = page.locator("#live .ms-viewport");
  const lazyMoving = await lazy.evaluate((element) => {
    element.scrollTop = 25;
    return new Promise<string[]>((resolve) => requestAnimationFrame(() =>
      resolve(Array.from(element.querySelectorAll(".ms-object-box"), (box) => box.textContent ?? ""))));
  });
  expect(lazyMoving).toEqual(["Lazy 0", "Lazy 1"]);
  await expect(page.locator("#lazy .ms-object-box")).toHaveText(["Lazy 0", "Lazy 1", "Lazy 2"]);
  const liveMoving = await live.evaluate((element) => {
    element.scrollTop = 25;
    return new Promise<string[]>((resolve) => requestAnimationFrame(() =>
      resolve(Array.from(element.querySelectorAll(".ms-object-box"), (box) => box.textContent ?? ""))));
  });
  expect(liveMoving).toEqual(["row-0", "row-1", "Pending"]);
  await expect(page.locator("#live .ms-object-box")).toHaveText(["row-0", "row-1", "row-2"]);
});

test("reserves measured object space while its content is deferred", async ({ page }) => {
  await page.goto("./defer.html");
  const root = page.locator("#measured");
  const viewport = root.locator(".ms-viewport");
  await expect(root.locator(".ms-object-box")).toHaveText(["Measured 0", "Measured 1"]);
  const moving = await viewport.evaluate((element) => {
    element.scrollTop = 25;
    return new Promise<{ text: string[]; height: number }>((resolve) => requestAnimationFrame(() => resolve({
      text: Array.from(element.querySelectorAll(".ms-object-box"), (box) => box.textContent ?? ""),
      height: element.querySelectorAll(".ms-object-box")[2]?.getBoundingClientRect().height ?? 0,
    })));
  });
  expect(moving.text).toEqual(["Measured 0", "Measured 1", "Measuring"]);
  expect(moving.height).toBeGreaterThanOrEqual(50);
  await expect(root.locator(".ms-object-box")).toHaveText(["Measured 0", "Measured 1", "Measured 2"]);
});
