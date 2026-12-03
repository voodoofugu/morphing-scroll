import { expect, test } from "@playwright/test";

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

test("touch drags both axes through the shared pointer handler", async ({ page }) => {
  await page.goto("./hybrid.html");
  const viewport = page.locator("#grid .ms-viewport");
  const box = await viewport.boundingBox();
  expect(box).not.toBeNull();
  const session = await page.context().newCDPSession(page);
  const at = (x: number, y: number) => [{ x: box!.x + x, y: box!.y + y }];
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(140, 80) });
  for (let step = 1; step <= 8; step++) {
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(140 - step * 10, 80 - step * 5) });
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft > 20 && element.scrollTop > 20))
    .toBe(true);
});

test("touch overscroll returns to the edge after release", async ({ page }) => {
  await page.goto("./hybrid.html");
  const viewport = page.locator("#grid .ms-viewport");
  const wrapper = viewport.locator(".ms-objects-wrapper");
  const box = await viewport.boundingBox();
  expect(box).not.toBeNull();
  const session = await page.context().newCDPSession(page);
  await viewport.evaluate((element) => { element.scrollTop = 20; });
  const at = (y: number) => [{ x: box!.x + 80, y: box!.y + y }];
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(30) });
  for (let step = 1; step <= 8; step++) {
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(30 + step * 6) });
  }
  await expect.poll(() => wrapper.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).m42))
    .toBeGreaterThan(0);
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => wrapper.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).m42))
    .toBe(0);
});

test("right-origin touch moves in logical reading order", async ({ page }) => {
  await page.goto("./from-right.html");
  const viewport = page.locator("#fixed .ms-viewport");
  const box = await viewport.boundingBox();
  expect(box).not.toBeNull();
  const session = await page.context().newCDPSession(page);
  const at = (x: number) => [{ x: box!.x + x, y: box!.y + 60 }];
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(80) });
  for (let step = 1; step <= 8; step++) {
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(80 + step * 8) });
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(async () => Number(await page.locator("#logical-position").textContent())).toBeGreaterThan(20);
});

test("default wheel control accepts touch content drag", async ({ page }) => {
  await page.goto("./hybrid.html");
  const viewport = page.locator("#column .ms-viewport");
  await viewport.scrollIntoViewIfNeeded();
  const box = await viewport.boundingBox();
  expect(box).not.toBeNull();
  const session = await page.context().newCDPSession(page);
  const at = (y: number) => [{ x: box!.x + 80, y: box!.y + y }];
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(90) });
  for (let step = 1; step <= 8; step++) {
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(90 - step * 6) });
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBeGreaterThan(20);
});

test("touch content drag settles on an object page without clicking its button", async ({ page }) => {
  await page.goto("./page-model.html");
  const viewport = page.locator("#frame .ms-viewport");
  const button = page.getByRole("button", { name: "Open object" });
  await expect.poll(() => page.locator("#metrics").textContent()).not.toBe("0");
  const box = await button.boundingBox();
  expect(box).not.toBeNull();
  const session = await page.context().newCDPSession(page);
  const at = (x: number) => [{ x, y: box!.y + box!.height / 2 }];
  const start = box!.x + box!.width / 2;
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(start) });
  for (let step = 1; step <= 8; step++) {
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(start - step * 14) });
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(210);
  await expect(page.locator("#clicks")).toHaveText("0");
});

test("touch content drag turns a viewport slider menu page", async ({ page }) => {
  await page.goto("./slider-window.html");
  const viewport = page.locator("#five .ms-viewport");
  const box = await viewport.boundingBox();
  expect(box).not.toBeNull();
  const session = await page.context().newCDPSession(page);
  const at = (x: number) => [{ x: box!.x + x, y: box!.y + 50 }];
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(150) });
  for (let step = 1; step <= 8; step++) {
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(150 - step * 12) });
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(200);
});

test("touch can drag a slider marker bar", async ({ page }) => {
  await page.goto("./slider-window.html");
  const root = page.locator("#drag-y");
  const markers = root.locator(".ms-slider-element");
  const first = await markers.first().boundingBox();
  const third = await markers.nth(2).boundingBox();
  expect(first).not.toBeNull();
  expect(third).not.toBeNull();
  const session = await page.context().newCDPSession(page);
  const x = first!.x + first!.width / 2;
  const at = (y: number) => [{ x, y }];
  const from = first!.y + first!.height / 2;
  const to = third!.y + third!.height / 2;
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(from) });
  for (let step = 1; step <= 8; step++) {
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(from + (to - from) * step / 8) });
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => root.locator(".ms-viewport").evaluate((element) => element.scrollTop)).toBe(200);
});

test("touch can drag a right-origin scroll thumb", async ({ page }) => {
  await page.goto("./from-right.html");
  const root = page.locator("#fixed");
  const thumb = await root.locator(".ms-thumb").boundingBox();
  const track = await root.locator(".ms-bar").boundingBox();
  expect(thumb).not.toBeNull();
  expect(track).not.toBeNull();
  const session = await page.context().newCDPSession(page);
  const from = thumb!.x + thumb!.width / 2;
  const to = track!.x + 5;
  const at = (x: number) => [{ x, y: thumb!.y + thumb!.height / 2 }];
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(from) });
  for (let step = 1; step <= 8; step++) {
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(from + (to - from) * step / 8) });
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => root.locator(".ms-viewport").evaluate((element) => element.scrollLeft)).toBe(0);
});
