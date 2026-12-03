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

  const measuredFrame = page.locator("#timeline-frame");
  const measuredBoxes = measuredFrame.locator(".ms-object-box");
  const measuredWidth = () => measuredBoxes.first().evaluate((element) => element.getBoundingClientRect().width);
  const childWidth = () => measuredBoxes.first().locator(".timeline-card").evaluate((element) => element.getBoundingClientRect().width);
  await expect.poll(measuredWidth).toBe(await childWidth());
  const initialWidth = await measuredWidth();
  await measuredFrame.evaluate((element) => { element.style.width = "360px"; });
  await expect.poll(measuredWidth).not.toBe(initialWidth);
  expect(await measuredWidth()).toBe(await childWidth());
  const measuredGap = await measuredBoxes.nth(1).evaluate((element, previous) =>
    element.getBoundingClientRect().left - previous!.getBoundingClientRect().right,
    await measuredBoxes.first().elementHandle(),
  );
  expect(measuredGap).toBe(16);
  const alignment = (index: number) => measuredFrame.evaluate((frame, objectIndex) => {
    const viewport = frame.querySelector(".ms-viewport")!;
    const box = frame.querySelectorAll(".ms-object-box")[objectIndex];
    const a = box.getBoundingClientRect();
    const b = viewport.getBoundingClientRect();
    return a.left + a.width / 2 - (b.left + b.width / 2);
  }, index);
  await expect.poll(() => alignment(0)).toBeCloseTo(0, 0);
  await measuredFrame.getByRole("button", { name: "Next page" }).click();
  await expect.poll(() => alignment(1)).toBeCloseTo(0, 0);
  await measuredFrame.evaluate((element) => { element.style.width = "420px"; });
  await expect.poll(() => alignment(1)).toBeCloseTo(0, 0);
  for (let index = 2; index < 7; index++) {
    await measuredFrame.getByRole("button", { name: "Next page" }).click();
    await expect.poll(() => alignment(index)).toBeCloseTo(0, 0);
  }
  await measuredFrame.getByRole("button", { name: "Previous page" }).click();
  await expect.poll(() => alignment(5)).toBeCloseTo(0, 0);
  await measuredFrame.locator(".ms-viewport").focus();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => alignment(4)).toBeCloseTo(0, 0);

  const menuFrame = page.locator("#menu-frame");
  const menuViewport = menuFrame.locator(".ms-viewport");
  const menuAlignment = (index: number) => menuFrame.evaluate((frame, objectIndex) => {
    const viewport = frame.querySelector(".ms-viewport")!;
    const object = frame.querySelectorAll(".ms-object-box")[objectIndex];
    return object.getBoundingClientRect().left - viewport.getBoundingClientRect().left;
  }, index);
  await expect(menuFrame.getByRole("button", { name: "Go to page 1" })).toHaveAttribute("aria-current", "page");
  await expect(menuFrame.locator(".menu-arrow-icon")).toHaveCount(2);
  expect(await menuFrame.getByRole("button", { name: "Next page" }).evaluate((element) => element.getBoundingClientRect().width)).toBe(44);
  const thirdMarker = await menuFrame.getByRole("button", { name: "Go to page 3" }).elementHandle();
  await menuFrame.getByRole("button", { name: "Go to page 3" }).click();
  await expect.poll(() => menuAlignment(2)).toBeCloseTo(0, 0);
  await expect(menuFrame.getByRole("button", { name: "Go to page 3" })).toHaveAttribute("aria-current", "page");
  expect(await menuFrame.getByRole("button", { name: "Go to page 3" }).evaluate((element, previous) => element === previous, thirdMarker)).toBe(true);
  await menuFrame.evaluate((element) => { element.style.width = "360px"; });
  await expect.poll(() => menuAlignment(2)).toBeCloseTo(0, 0);
  await expect(menuViewport).toHaveJSProperty("scrollLeft", 720);
  await expect(menuFrame.getByRole("button", { name: "Go to page 3" })).toHaveAttribute("aria-current", "page");
  expect(await menuFrame.locator(".ms-object-box").first().evaluate((element) => element.clientWidth)).toBe(
    await menuViewport.evaluate((element) => element.clientWidth),
  );
  await menuFrame.evaluate(() => new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  }));
  await menuViewport.focus();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => menuAlignment(1)).toBeCloseTo(0, 0);

  const natural = page.locator("#natural-content .ms-viewport");
  const naturalBar = page.locator("#natural-content .ms-bar");
  const naturalThumb = naturalBar.locator(".ms-thumb");
  await expect(naturalBar).toBeVisible();
  expect(await naturalThumb.evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThan(32);
  expect(await natural.evaluate((element) => element.scrollHeight)).toBeGreaterThan(270);
  await natural.evaluate((element) => { element.scrollTop = 180; });
  await expect(natural).toHaveJSProperty("scrollTop", 180);
  await expect.poll(() => naturalThumb.evaluate((element) => element.getBoundingClientRect().top)).toBeGreaterThan(
    await naturalBar.evaluate((element) => element.getBoundingClientRect().top),
  );
  await naturalThumb.scrollIntoViewIfNeeded();
  const thumbBox = await naturalThumb.boundingBox();
  expect(thumbBox).not.toBeNull();
  await page.mouse.move(thumbBox!.x + thumbBox!.width / 2, thumbBox!.y + thumbBox!.height / 2);
  await page.mouse.down();
  await page.mouse.move(thumbBox!.x + thumbBox!.width / 2, thumbBox!.y + thumbBox!.height / 2 + 120, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => natural.evaluate((element) => element.scrollTop)).toBeGreaterThan(180);
  await natural.evaluate((element) => { element.scrollTop = 0; });
  await naturalBar.scrollIntoViewIfNeeded();
  const barBox = await naturalBar.boundingBox();
  expect(barBox).not.toBeNull();
  await page.mouse.click(barBox!.x + barBox!.width / 2, barBox!.y + barBox!.height - 5);
  await expect.poll(() => natural.evaluate((element) => element.scrollTop)).toBeGreaterThan(180);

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
