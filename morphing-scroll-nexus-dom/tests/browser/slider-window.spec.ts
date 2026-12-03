import { expect, test } from "@playwright/test";

const shown = (root: import("@playwright/test").Locator) => root.locator(".ms-slider-element").evaluateAll((buttons) =>
  buttons.map((button) => Number(button.getAttribute("ms-page")) + 1));

test("keeps five page markers around the active page and preserves shared DOM", async ({ page }) => {
  await page.goto("./slider-window.html");
  const root = page.locator("#five");
  const slider = root.locator(".ms-slider");
  await expect(slider).toHaveAttribute("ms-windowed", "");
  await expect.poll(() => shown(root)).toEqual([1, 2, 3, 4, 5]);
  await expect(slider).toHaveClass(/ms-more-after/);
  const third = await root.locator('[ms-page="2"]').elementHandle();
  await root.getByRole("button", { name: "Go to page 4" }).click();
  await expect.poll(() => shown(root)).toEqual([2, 3, 4, 5, 6]);
  await expect(slider).toHaveClass(/ms-more-before/);
  await expect(slider).toHaveClass(/ms-more-after/);
  expect(await root.locator('[ms-page="2"]').evaluate((element, previous) => element === previous, third)).toBe(true);
  await root.getByRole("button", { name: "Go to page 6" }).click();
  await expect.poll(() => shown(root)).toEqual([4, 5, 6, 7, 8]);
  await root.getByRole("button", { name: "Go to page 4" }).click();
  await expect.poll(() => shown(root)).toEqual([2, 3, 4, 5, 6]);
});

test("clamps small windows and follows right-origin end position", async ({ page }) => {
  await page.goto("./slider-window.html");
  const two = page.locator("#two");
  await expect.poll(() => shown(two)).toEqual([1, 2]);
  await two.getByRole("button", { name: "Go to page 2" }).click();
  await expect.poll(() => shown(two)).toEqual([2, 3]);

  const right = page.locator("#right");
  await expect.poll(() => shown(right)).toEqual([6, 7, 8, 9, 10]);
  const positions = await right.locator(".ms-slider-element").evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().left));
  expect(positions[0]).toBeGreaterThan(positions[1]);
  await expect(right.locator('[ms-page="9"]')).toHaveAttribute("aria-current", "page");
});

test("updates a vertical window after free scrolling", async ({ page }) => {
  await page.goto("./slider-window.html");
  const root = page.locator("#vertical");
  await root.locator(".ms-viewport").evaluate((element) => { element.scrollTop = 500; });
  await expect.poll(() => shown(root)).toEqual([4, 5, 6, 7, 8]);
  await expect(root.locator('[ms-page="5"]')).toHaveAttribute("aria-current", "page");
});

test("drags a slider bar across pages and reports each step", async ({ page }) => {
  await page.goto("./slider-window.html");
  const root = page.locator("#drag-y");
  const slider = root.locator(".ms-slider");
  const centers = await slider.locator(".ms-slider-element").evaluateAll((buttons) => buttons.slice(0, 4).map((button) => {
    const rect = button.getBoundingClientRect(); return [rect.left + rect.width / 2, rect.top + rect.height / 2];
  }));
  await page.mouse.move(centers[0][0], centers[0][1]);
  await page.mouse.down();
  await expect(slider).toHaveClass(/ms-grabbing/);
  await page.mouse.move(centers[3][0], centers[3][1], { steps: 12 });
  await page.mouse.up();
  await expect(slider).not.toHaveClass(/ms-grabbing/);
  await expect.poll(() => root.locator(".ms-viewport").evaluate((element) => element.scrollTop)).toBe(300);
  await expect.poll(() => page.evaluate(() => (window as any).sliderDragNavigation)).toEqual([
    "bar:y:0->1", "bar:y:1->2", "bar:y:2->3",
  ]);
});

test("drags right-origin and limited slider bars in reading order", async ({ page }) => {
  await page.goto("./slider-window.html");
  const right = page.locator("#drag-x");
  const rightCenters = await right.locator(".ms-slider-element").evaluateAll((buttons) => buttons.slice(0, 3).map((button) => {
    const rect = button.getBoundingClientRect(); return [rect.left + rect.width / 2, rect.top + rect.height / 2];
  }));
  await page.mouse.move(rightCenters[0][0], rightCenters[0][1]);
  await page.mouse.down();
  await page.mouse.move(rightCenters[2][0], rightCenters[2][1], { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => right.locator(".ms-viewport").evaluate((element) => element.scrollLeft)).toBe(1400);

  const limited = page.locator("#drag-limited");
  const first = await limited.locator('.ms-slider-element[ms-page="0"]').boundingBox();
  const second = await limited.locator('.ms-slider-element[ms-page="1"]').boundingBox();
  expect(first).not.toBeNull();
  expect(second).not.toBeNull();
  const x = first!.x + first!.width / 2;
  const y = first!.y + first!.height / 2;
  const step = second!.y - first!.y;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 7 * step, { steps: 14 });
  await page.mouse.up();
  await expect.poll(() => limited.locator(".ms-viewport").evaluate((element) => element.scrollTop)).toBe(700);
  await expect.poll(() => shown(limited)).toEqual([6, 7, 8, 9]);
});

test("repeats a single custom marker across a draggable slider bar", async ({ page }) => {
  await page.goto("./slider-window.html");
  const root = page.locator("#drag-single");
  const markers = root.locator(".ms-slider-element");
  await expect(markers).toHaveCount(10);
  await expect(markers.nth(5)).toContainText("•");
  const first = await markers.first().boundingBox();
  const third = await markers.nth(2).boundingBox();
  expect(first).not.toBeNull();
  expect(third).not.toBeNull();
  const x = first!.x + first!.width / 2;
  await page.mouse.move(x, first!.y + first!.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, third!.y + third!.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => root.locator(".ms-viewport").evaluate((element) => element.scrollTop)).toBe(200);
});

test("keeps slider markers as drag targets while short nudges leave the page in place", async ({ page }) => {
  await page.goto("./slider-window.html");
  const root = page.locator("#drag-y");
  const marker = root.locator(".ms-slider-element").nth(2);
  await expect(marker).toHaveCount(1);
  expect(await marker.evaluate((element) => element.tagName)).toBe("DIV");
  const box = await marker.boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 3);
  await page.mouse.up();
  await expect(root.locator(".ms-viewport")).toHaveJSProperty("scrollTop", 0);
  expect(await page.evaluate(() => (window as any).sliderDragNavigation)).toEqual([]);
});
