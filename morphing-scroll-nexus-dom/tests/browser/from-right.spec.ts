import { expect, test } from "@playwright/test";

test("lays out a horizontal list from the right and keeps commands in logical coordinates", async ({ page }) => {
  await page.goto("./from-right.html");
  const root = page.locator("#fixed");
  const viewport = root.locator(".ms-viewport");
  const boxes = root.locator(".ms-object-box");
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(500);
  await expect.poll(() => boxes.first().evaluate((element) => element.getBoundingClientRect().right)).toBeCloseTo(
    await viewport.evaluate((element) => element.getBoundingClientRect().right), 0,
  );
  await expect(page.locator("#logical-position")).toHaveText("0");
  const firstThumb = await root.locator(".ms-thumb").evaluate((element) => element.getBoundingClientRect().left);

  await page.evaluate(() => (window as any).fixed.current.scrollTo(180, { duration: 0 }));
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(320);
  await expect(page.locator("#logical-position")).toHaveText("180");
  await expect.poll(() => boxes.nth(2).evaluate((element) => element.getBoundingClientRect().right)).toBeCloseTo(
    await viewport.evaluate((element) => element.getBoundingClientRect().right), 0,
  );
  expect(await root.locator(".ms-thumb").evaluate((element) => element.getBoundingClientRect().left)).toBeLessThan(firstThumb);
});

test("keeps a reversed virtual window and reaches objects outside it", async ({ page }) => {
  await page.goto("./from-right.html");
  const root = page.locator("#virtual");
  const viewport = root.locator(".ms-viewport");
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(8690);
  await expect(root.locator(".ms-object-box").first()).toHaveAttribute("ms-child", "1");
  await page.evaluate(() => (window as any).virtual.current.scrollToObject(50, { duration: 0 }));
  await expect(root.locator('.ms-object-box[ms-child="50"]')).toBeVisible();
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(4280);
});

test("reverses normal flow, page markers, arrows, and cross-axis bar placement", async ({ page }) => {
  await page.goto("./from-right.html");
  const flow = page.locator("#flow");
  const flowPositions = await flow.locator(".ms-object-box").evaluateAll((boxes) => boxes.map((box) => box.getBoundingClientRect().left));
  expect(flowPositions[0]).toBeGreaterThan(flowPositions[1]);
  expect(flowPositions[1]).toBeGreaterThan(flowPositions[2]);
  await expect.poll(() => flow.locator(".ms-object-box").first().evaluate((element) => element.getBoundingClientRect().right)).toBeCloseTo(
    await flow.locator(".ms-viewport").evaluate((element) => element.getBoundingClientRect().right), 0,
  );

  const slider = page.locator("#slider");
  const viewport = slider.locator(".ms-viewport");
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(600);
  const markers = await slider.locator(".ms-slider-element").evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().left));
  expect(markers[0]).toBeGreaterThan(markers[1]);
  await slider.getByRole("button", { name: "Next page" }).click();
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(300);
  await viewport.focus();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(0);

  const vertical = page.locator("#vertical");
  const barLeft = await vertical.locator(".ms-bar").evaluate((element) => element.getBoundingClientRect().left);
  const viewportLeft = await vertical.locator(".ms-viewport").evaluate((element) => element.getBoundingClientRect().left);
  expect(barLeft).toBe(viewportLeft);
  const objectRight = await vertical.locator(".ms-object-box").first().evaluate((element) => element.getBoundingClientRect().right);
  const viewportRight = await vertical.locator(".ms-viewport").evaluate((element) => element.getBoundingClientRect().right);
  expect(objectRight).toBe(viewportRight);
});

test("keeps logical position through resize and centers measured object pages", async ({ page }) => {
  await page.goto("./from-right.html");
  const responsive = page.locator("#responsive");
  const view = responsive.locator(".ms-viewport");
  await expect.poll(() => view.evaluate((element) => element.scrollLeft)).toBe(500);
  await page.evaluate(() => (window as any).responsive.current.scrollTo(120, { duration: 0 }));
  await expect.poll(() => view.evaluate((element) => element.scrollLeft)).toBe(380);
  await responsive.evaluate((element) => { (element as HTMLElement).style.width = "400px"; });
  await expect.poll(() => view.evaluate((element) => element.scrollLeft)).toBe(280);

  const measured = page.locator("#measured");
  const measuredView = measured.locator(".ms-viewport");
  const alignment = (index: number) => measured.evaluate((element, value) => {
    const viewport = element.querySelector(".ms-viewport")!.getBoundingClientRect();
    const box = element.querySelectorAll(".ms-object-box")[value].getBoundingClientRect();
    return box.left + box.width / 2 - (viewport.left + viewport.width / 2);
  }, index);
  await expect.poll(() => alignment(0)).toBeCloseTo(0, 0);
  await page.evaluate(() => (window as any).measured.current.scrollToObject(3, { duration: 0 }));
  await expect.poll(() => alignment(2)).toBeCloseTo(0, 0);
  expect(await measuredView.evaluate((element) => element.scrollLeft)).toBeLessThan(
    await measuredView.evaluate((element) => element.scrollWidth - element.clientWidth),
  );
});

test("maps wheel and mouse drag toward the next right-to-left object", async ({ page }) => {
  await page.goto("./from-right.html");
  const root = page.locator("#fixed");
  const viewport = root.locator(".ms-viewport");
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(500);
  await viewport.dispatchEvent("wheel", { deltaY: 90, deltaX: 0 });
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(410);
  await expect(page.locator("#logical-position")).toHaveText("90");

  const rect = await viewport.boundingBox();
  expect(rect).not.toBeNull();
  await page.mouse.move(rect!.x + 120, rect!.y + 60);
  await page.mouse.down();
  await page.mouse.move(rect!.x + 180, rect!.y + 60, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(350);
  await expect(page.locator("#logical-position")).toHaveText("150");
});

test("measures reversed virtual cells and keeps the requested window populated", async ({ page }) => {
  await page.goto("./from-right.html");
  const root = page.locator("#variable");
  const viewport = root.locator(".ms-viewport");
  await expect(root.locator('.ms-object-box[ms-child="1"]')).toBeVisible();
  await page.evaluate(() => (window as any).variable.current.scrollToObject(40, { duration: 0 }));
  await expect(root.locator('.ms-object-box[ms-child="40"]')).toBeVisible();
  const windowSize = await root.locator(".ms-object-box").count();
  expect(windowSize).toBeGreaterThan(1);
  expect(windowSize).toBeLessThan(12);
  const forty = await root.locator('.ms-object-box[ms-child="40"]').evaluate((element) => element.getBoundingClientRect());
  const fortyOne = await root.locator('.ms-object-box[ms-child="41"]').evaluate((element) => element.getBoundingClientRect());
  expect(forty.left).toBeGreaterThan(fortyOne.left);
  expect(await viewport.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
});

test("keeps a live list at the same logical place when an item is appended", async ({ page }) => {
  await page.goto("./from-right.html");
  const root = page.locator("#live");
  const viewport = root.locator(".ms-viewport");
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(190);
  await page.evaluate(() => (window as any).live.current.scrollTo(90, { duration: 0 }));
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(100);
  await page.locator("#append-live").click();
  await expect.poll(() => viewport.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(280);
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(190);
});

test("moves a reversed thumb toward the physical left to reach the logical end", async ({ page }) => {
  await page.goto("./from-right.html");
  const root = page.locator("#fixed");
  const viewport = root.locator(".ms-viewport");
  const thumb = root.locator(".ms-thumb");
  const track = root.locator(".ms-bar");
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(500);
  const start = await thumb.boundingBox();
  const bounds = await track.boundingBox();
  expect(start).not.toBeNull();
  expect(bounds).not.toBeNull();
  await page.mouse.move(start!.x + start!.width / 2, start!.y + start!.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds!.x + 5, start!.y + start!.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(0);
  await expect(root.locator(".ms-edge.ms-left")).toHaveCSS("--ms-edge-visibility", "0");
  await expect(root.locator(".ms-edge.ms-right")).toHaveCSS("--ms-edge-visibility", "1");
});

test("applies initial pixel and end positions from the right", async ({ page }) => {
  await page.goto("./from-right.html");
  await expect.poll(() => page.locator("#initial-pixel .ms-viewport").evaluate((element) => element.scrollLeft)).toBe(100);
  await expect.poll(() => page.locator("#initial-end .ms-viewport").evaluate((element) => element.scrollLeft)).toBe(0);
});
