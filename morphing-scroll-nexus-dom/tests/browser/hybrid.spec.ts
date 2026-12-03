import { expect, test } from "@playwright/test";

test("lays out a fixed hybrid grid and moves on both axes", async ({ page }) => {
  await page.goto("./hybrid.html");
  const root = page.locator("#grid");
  const viewport = root.locator(".ms-viewport");
  const wrapper = root.locator(".ms-objects-wrapper");
  await expect(wrapper).toHaveCSS("width", "260px");
  await expect(wrapper).toHaveCSS("height", "270px");
  await expect(root.locator('[ms-child="6"]')).toHaveCSS("transform", "matrix(1, 0, 0, 1, 180, 70)");
  await page.evaluate(() => (window as any).hybridGrid.current.scrollToObject("cell-11", { duration: 0 }));
  await expect.poll(() => viewport.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([80, 150]);
  await expect.poll(() => page.evaluate(() => (window as any).hybridPositions.at(-1))).toEqual([80, 150]);
  await page.evaluate(() => (window as any).hybridGrid.current.scrollTo([0, 0], { duration: 0 }));
  await root.locator('[ms-child="1"]').evaluate((element) => { (element as HTMLElement).tabIndex = -1; (element as HTMLElement).focus(); });
  await page.keyboard.press("ArrowRight");
  await expect(root.locator('[ms-child="2"]')).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(root.locator('[ms-child="3"]')).toBeFocused();
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(80);
});

test("uses one vertical line by default while retaining horizontal overflow", async ({ page }) => {
  await page.goto("./hybrid.html");
  const root = page.locator("#column");
  await expect(root.locator(".ms-objects-wrapper")).toHaveCSS("width", "240px");
  await expect(root.locator(".ms-objects-wrapper")).toHaveCSS("height", "270px");
  await page.evaluate(() => (window as any).hybridColumn.current.scrollTo([60, 100], { duration: 0 }));
  await expect.poll(() => root.locator(".ms-viewport").evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([60, 100]);
});

test("fills hybrid columns and drags both scroll axes", async ({ page }) => {
  await page.goto("./hybrid.html");
  const ordered = page.locator("#column-order");
  await expect(ordered.locator(".ms-objects-wrapper")).toHaveCSS("width", "260px");
  await expect(ordered.locator('[ms-child="3"]')).toHaveCSS("transform", "matrix(1, 0, 0, 1, 90, 0)");
  const grid = page.locator("#grid .ms-viewport");
  const box = await grid.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + 100, box!.y + 70);
  await page.mouse.down();
  await page.mouse.move(box!.x + 40, box!.y + 20, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => grid.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([60, 50]);
});

test("keeps only intersecting cells in a two-axis virtual window", async ({ page }) => {
  await page.goto("./hybrid.html");
  const root = page.locator("#virtual");
  const rows = root.locator(".ms-object-box");
  await expect(rows).toHaveText(["Virtual 1", "Virtual 2", "Virtual 4", "Virtual 5"]);
  const retained = await rows.last().elementHandle();
  await page.evaluate(() => (window as any).hybridVirtual.current.scrollTo([80, 70], { duration: 0 }));
  await expect(rows).toHaveText(["Virtual 5", "Virtual 6", "Virtual 8", "Virtual 9"]);
  expect(await rows.first().evaluate((element, previous) => element === previous, retained)).toBe(true);
});

test("keeps visited hybrid cells mounted in lazy mode", async ({ page }) => {
  await page.goto("./hybrid.html?lazy");
  const rows = page.locator("#virtual .ms-object-box");
  await expect(rows).toHaveCount(4);
  await page.evaluate(() => (window as any).hybridVirtual.current.scrollTo([80, 70], { duration: 0 }));
  await expect(rows).toHaveText(["Virtual 1", "Virtual 2", "Virtual 4", "Virtual 5", "Virtual 6", "Virtual 8", "Virtual 9"]);
});

test("starts a hybrid grid at the right and keeps virtual windows in logical x", async ({ page }) => {
  await page.goto("./hybrid.html");
  const root = page.locator("#right");
  const viewport = root.locator(".ms-viewport");
  const rows = root.locator(".ms-object-box");
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(80);
  await expect(rows).toHaveText(["Right 1", "Right 2", "Right 4", "Right 5"]);
  await page.evaluate(() => (window as any).hybridRight.current.scrollToObject("right-9", { duration: 0 }));
  await expect.poll(() => viewport.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([0, 140]);
  await expect(rows).toHaveText(["Right 8", "Right 9", "Right 11", "Right 12"]);
});

test("keeps keyed live hybrid cells through reorder and append", async ({ page }) => {
  await page.goto("./hybrid.html");
  const root = page.locator("#live");
  const rows = root.locator(".ms-object-box");
  const wrapper = root.locator(".ms-objects-wrapper");
  await page.evaluate(() => (window as any).hybridLive.current.scrollTo([80, 70], { duration: 0 }));
  await expect(rows).toHaveText(["live-5", "live-6", "live-8", "live-9"]);
  const fifth = await rows.first().elementHandle();
  await page.locator("#swap-live").click();
  await expect(rows).toHaveText(["live-6", "live-5", "live-8", "live-9"]);
  expect(await rows.nth(1).evaluate((element, previous) => element === previous, fifth)).toBe(true);
  await page.locator("#append-live").click();
  await expect(wrapper).toHaveCSS("height", "340px");
  await page.evaluate(() => (window as any).hybridLive.current.scrollToObject("live-13", { duration: 0 }));
  await expect(rows.last()).toHaveText("live-13");
});

test("closes both dimensions after clearing an empty hybrid cell", async ({ page }) => {
  await page.goto("./hybrid.html");
  for (const selector of ["#empty-grid", "#empty-live"]) {
    const root = page.locator(selector);
    const rows = root.locator(".ms-object-box");
    await expect(rows).toHaveCount(4);
    await expect(root.locator(".ms-objects-wrapper")).toHaveCSS("height", "130px");
    await expect(rows.first()).toHaveAttribute("aria-setsize", "4");
    await expect(rows.first()).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
  }
});

test("opens at both ends and follows only the selected hybrid axis", async ({ page }) => {
  await page.goto("./hybrid.html");
  const viewport = page.locator("#end-grid .ms-viewport");
  await expect.poll(() => viewport.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([80, 10]);
  await page.locator("#append-end").click({ clickCount: 3 });
  await expect.poll(() => viewport.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([80, 80]);
  await viewport.evaluate((element) => { element.scrollTop = 20; });
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBe(20);
  await page.locator("#append-end").click();
  await expect.poll(() => viewport.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(150);
  expect(await viewport.evaluate((element) => element.scrollTop)).toBe(20);
});

test("switches hybrid wheel priority with Shift and falls back to the scrollable axis", async ({ page }) => {
  await page.goto("./hybrid.html");
  const viewport = page.locator("#wheel-grid .ms-viewport");
  await viewport.hover();
  await page.mouse.wheel(0, 60);
  await expect.poll(() => viewport.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([60, 0]);
  await page.keyboard.down("Shift");
  await page.mouse.wheel(0, 60);
  await expect.poll(() => viewport.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([60, 60]);
  await page.keyboard.up("Shift");
  const fallback = page.locator("#wheel-fallback .ms-viewport");
  await fallback.hover();
  await page.mouse.wheel(0, 60);
  await expect.poll(() => fallback.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([0, 60]);
  const combo = page.locator("#wheel-combo .ms-viewport");
  await combo.focus();
  await combo.hover();
  await page.keyboard.down("Shift");
  await page.mouse.wheel(0, 40);
  await expect.poll(() => combo.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([40, 0]);
  await page.keyboard.down("x");
  await page.mouse.wheel(0, 40);
  await expect.poll(() => combo.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([40, 40]);
  await page.keyboard.up("x");
  await page.keyboard.up("Shift");
});

test("reports two-axis content visibility and clipped sides", async ({ page }) => {
  await page.goto("./hybrid.html");
  const first = page.locator("#tracking .ms-object-box").first();
  await expect(first).toHaveCSS("--ms-content-visibility", "1");
  await page.evaluate(() => (window as any).hybridTracking.current.scrollTo([40, 30], { duration: 0 }));
  await expect(first).toHaveCSS("--ms-content-visibility", "0.5");
  await expect(first).toHaveClass(/ms-outside-left/);
  await expect(first).toHaveClass(/ms-outside-top/);
});

test("renders four independent hybrid edges including right-origin sides", async ({ page }) => {
  await page.goto("./hybrid.html");
  const root = page.locator("#tracking");
  await expect(root.locator(".ms-edge")).toHaveCount(4);
  await expect(root.locator(".ms-edge-inner span")).toHaveCount(4);
  await expect(root.locator(".ms-left")).toHaveClass(/ms-disabled/);
  await expect(root.locator(".ms-top")).toHaveClass(/ms-disabled/);
  await expect(root.locator(".ms-right")).toHaveCSS("--ms-edge-visibility", "1");
  await expect(root.locator(".ms-bottom")).toHaveCSS("--ms-edge-visibility", "1");
  await page.evaluate(() => (window as any).hybridTracking.current.scrollTo([80, 150], { duration: 0 }));
  await expect(root.locator(".ms-left")).toHaveCSS("--ms-edge-visibility", "1");
  await expect(root.locator(".ms-top")).toHaveCSS("--ms-edge-visibility", "1");
  await expect(root.locator(".ms-right")).toHaveClass(/ms-disabled/);
  await expect(root.locator(".ms-bottom")).toHaveClass(/ms-disabled/);
  const reversed = page.locator("#right");
  await expect(reversed.locator(".ms-edge")).toHaveCount(4);
  await expect(reversed.locator(".ms-right")).toHaveClass(/ms-disabled/);
  await expect(reversed.locator(".ms-left")).toHaveCSS("--ms-edge-visibility", "1");
});

test("accounts for wrapper margins in hybrid commands and virtual windows", async ({ page }) => {
  await page.goto("./hybrid.html");
  const root = page.locator("#wrapped");
  const viewport = root.locator(".ms-viewport");
  const wrapper = root.locator(".ms-objects-wrapper");
  const rows = root.locator(".ms-object-box");
  await expect(wrapper).toHaveCSS("margin", "10px 20px 30px 40px");
  await expect(wrapper).toHaveCSS("width", "300px");
  await expect(wrapper).toHaveCSS("height", "280px");
  await expect(rows).toHaveText(["Wrap 1", "Wrap 2", "Wrap 4", "Wrap 5"]);
  await page.evaluate(() => (window as any).hybridWrapped.current.scrollToObject("wrap-5", { duration: 0 }));
  await expect.poll(() => viewport.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([130, 80]);
  await expect(rows).toHaveText(["Wrap 5", "Wrap 6", "Wrap 8", "Wrap 9"]);
  const reversed = page.locator("#wrapped-right");
  const reverseViewport = reversed.locator(".ms-viewport");
  await expect.poll(() => reverseViewport.evaluate((element) => element.scrollLeft)).toBe(180);
  await expect(reversed.locator(".ms-object-box")).toHaveText(["Wrap right 1", "Wrap right 2", "Wrap right 4", "Wrap right 5"]);
  await page.evaluate(() => (window as any).hybridWrappedRight.current.scrollToObject("wrapright-5", { duration: 0 }));
  await expect.poll(() => reverseViewport.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([70, 80]);
  const center = page.locator("#wrapper-center .ms-object-box");
  expect(await center.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const viewport = element.closest(".ms-viewport")!.getBoundingClientRect();
    return [box.left - viewport.left, box.top - viewport.top];
  })).toEqual([50, 30]);
});

test("keeps both native scrollbar axes with bar true", async ({ page }) => {
  await page.goto("./hybrid.html");
  const viewport = page.locator("#native-bars .ms-viewport");
  await expect(viewport).toHaveCSS("overflow-x", "auto");
  await expect(viewport).toHaveCSS("overflow-y", "auto");
  await viewport.evaluate((element) => { element.scrollLeft = 80; element.scrollTop = 150; });
  await expect.poll(() => viewport.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([80, 150]);
});

test("uses the matching diagonal wheel channel and normalizes line deltas", async ({ page }) => {
  await page.goto("./hybrid.html");
  const viewport = page.locator("#wheel-grid .ms-viewport");
  await viewport.hover();
  await page.mouse.wheel(30, 60);
  await expect.poll(() => viewport.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([30, 0]);
  await viewport.dispatchEvent("wheel", { deltaX: 0, deltaY: 1, deltaMode: 1 });
  await expect.poll(() => viewport.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([70, 0]);
});
