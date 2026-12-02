import { expect, test } from "@playwright/test";

test("the standalone nexus-dom playground runs its public examples", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/playground/");

  const list = page.locator("#live-list");
  const rows = list.locator(".ms-object-box");
  await expect(page.getByRole("heading", { name: "Scroll under test" })).toBeVisible();
  await expect(list.locator("#list-count")).toHaveText("1000 objects");
  await expect(rows).toHaveCount(6);
  const first = await rows.first().elementHandle();

  await page.locator("#rename").click();
  await expect(rows.first()).toContainText("Object 0001 · edited");
  expect(await rows.first().evaluate((element, previous) => element === previous, first)).toBe(true);

  await page.locator("#prepend").click();
  await expect(list.locator("#list-count")).toHaveText("1001 objects");
  await expect(rows.first()).toContainText("Added 1001");
  expect(await rows.nth(1).evaluate((element, previous) => element === previous, first)).toBe(true);

  await page.locator("#reset").click();
  await expect(list.locator("#list-count")).toHaveText("1000 objects");
  await expect(rows.first()).toContainText("Object 0001");

  const frame = page.locator("#live-frame");
  const viewport = list.locator(".ms-viewport");
  expect(await viewport.evaluate((element) => element.clientWidth)).toBe(
    await frame.evaluate((element) => element.clientWidth),
  );
  await frame.evaluate((element) => { element.style.height = "120px"; });
  await expect(rows).toHaveCount(3);
  await frame.evaluate((element) => { element.style.height = "270px"; });
  await expect(rows).toHaveCount(6);

  const horizontal = page.locator("#horizontal .ms-viewport");
  await horizontal.dispatchEvent("wheel", { deltaY: 120, deltaX: 0 });
  await expect.poll(() => horizontal.evaluate((element) => element.scrollLeft)).toBe(120);

  const natural = page.locator("#natural-content .ms-viewport");
  expect(await natural.evaluate((element) => element.scrollHeight)).toBeGreaterThan(270);
  await natural.evaluate((element) => { element.scrollTop = 180; });
  await expect(natural).toHaveJSProperty("scrollTop", 180);

  const flow = page.locator("#flow-list .ms-object-box");
  await expect(flow).toHaveCount(3);
  const retained = await flow.first().elementHandle();
  const gap = await flow.nth(1).evaluate((element, previous) =>
    element.getBoundingClientRect().top - previous!.getBoundingClientRect().bottom,
    retained,
  );
  expect(gap).toBe(8);
  await page.locator("#append-note").click();
  await expect(flow).toHaveCount(4);
  expect(await flow.first().evaluate((element, previous) => element === previous, retained)).toBe(true);

  await expect(page.locator("#tracker-size")).not.toHaveText("0px × 0px");
  expect(errors).toEqual([]);
});

test("auto-sized scrolls fill a narrow host without page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/playground/");

  const frame = page.locator("#live-frame");
  const viewport = frame.locator(".ms-viewport");
  const firstObject = frame.locator(".ms-object-box").first();
  await expect(firstObject).toBeVisible();
  expect(await viewport.evaluate((element) => element.clientWidth)).toBe(
    await frame.evaluate((element) => element.clientWidth),
  );
  expect(await firstObject.evaluate((element) => element.clientWidth)).toBe(
    await viewport.evaluate((element) => element.clientWidth),
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
