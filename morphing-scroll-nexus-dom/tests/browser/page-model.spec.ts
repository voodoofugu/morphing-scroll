import { expect, test } from "@playwright/test";

const dragMarker = async (page: import("@playwright/test").Page, frame: import("@playwright/test").Locator, from: number, to: number) => {
  const markers = frame.locator(".ms-slider-element");
  const first = await markers.nth(from).boundingBox();
  const last = await markers.nth(to).boundingBox();
  expect(first).not.toBeNull();
  expect(last).not.toBeNull();
  await page.mouse.move(first!.x + first!.width / 2, first!.y + first!.height / 2);
  await page.mouse.down();
  await page.mouse.move(last!.x + last!.width / 2, last!.y + last!.height / 2, { steps: 8 });
  await page.mouse.up();
};

test("keeps the last start-aligned object page reachable after viewport growth", async ({ page }) => {
  await page.goto("./page-model.html");
  const frame = page.locator("#frame");
  const last = frame.locator(".ms-object-box").last();
  const offset = () => frame.evaluate((element) => {
    const viewport = element.querySelector(".ms-viewport")!;
    const object = element.querySelectorAll(".ms-object-box")[2];
    return object.getBoundingClientRect().left - viewport.getBoundingClientRect().left;
  });
  await expect(last).toBeVisible();
  await expect.poll(() => frame.locator(".ms-object-box").nth(1).evaluate((element) => element.getBoundingClientRect().width)).toBe(200);
  await expect.poll(() => frame.locator(".ms-object-box").nth(1).evaluate((element) => element.getBoundingClientRect().height)).toBe(100);
  await expect.poll(() => page.locator("#metrics").textContent()).not.toBe("0");
  await frame.getByRole("button", { name: "Next page" }).click();
  await expect.poll(() => frame.locator(".ms-viewport").evaluate((element) => element.scrollLeft)).toBe(210);
  await frame.getByRole("button", { name: "Next page" }).click();
  await expect.poll(offset).toBeCloseTo(0, 0);

  await frame.evaluate((element) => { element.style.width = "400px"; });
  await expect.poll(offset).toBeCloseTo(0, 0);
});

test("mouse drag advances a page without turning a button drag into a click", async ({ page }) => {
  await page.goto("./page-model.html");
  const frame = page.locator("#frame");
  const viewport = frame.locator(".ms-viewport");
  const button = frame.getByRole("button", { name: "Open object" });
  await button.click();
  await expect(page.locator("#clicks")).toHaveText("1");

  const box = await button.boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 110, y, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(210);
  await expect(page.locator("#clicks")).toHaveText("1");
  await expect(page.locator("#navigation")).toHaveText("scroll:x:0->1;");
  await expect(viewport).toHaveCSS("scroll-snap-type", "x mandatory");
});

test("object slider marker drag selects the shared page stops", async ({ page }) => {
  await page.goto("./page-model.html");
  const frame = page.locator("#frame");
  const viewport = frame.locator(".ms-viewport");
  await expect(frame.locator(".ms-edge.ms-left")).toHaveCSS("--ms-edge-visibility", "0");
  await expect(frame.locator(".ms-edge.ms-right")).toHaveCSS("--ms-edge-visibility", "1");
  await expect(frame.locator(".ms-object-box").first()).toHaveCSS("--ms-content-visibility", "1");
  await viewport.dispatchEvent("wheel", { deltaY: 120, deltaX: 0 });
  await expect(viewport).toHaveJSProperty("scrollLeft", 0);
  await dragMarker(page, frame, 0, 2);
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(420);
  await expect(frame.locator(".ms-slider-element").nth(2)).toHaveAttribute("aria-current", "page");
  await expect(frame.locator(".ms-edge.ms-left")).toHaveCSS("--ms-edge-visibility", "1");
  await expect(frame.locator(".ms-edge.ms-right")).toHaveCSS("--ms-edge-visibility", "0");
  await expect(frame.locator(".ms-object-box").first()).toHaveCSS("--ms-content-visibility", "0");
});

test("steps through centered vertical object pages with buttons and keys", async ({ page }) => {
  await page.goto("./page-model.html");
  const frame = page.locator("#vertical-frame");
  const alignment = (index: number) => frame.evaluate((element, objectIndex) => {
    const viewport = element.querySelector(".ms-viewport")!;
    const object = element.querySelectorAll(".ms-object-box")[objectIndex];
    const a = object.getBoundingClientRect();
    const b = viewport.getBoundingClientRect();
    return a.top + a.height / 2 - (b.top + b.height / 2);
  }, index);
  await expect.poll(() => alignment(0)).toBeCloseTo(0, 0);
  await frame.getByRole("button", { name: "Next page" }).click();
  await expect.poll(() => alignment(1)).toBeCloseTo(0, 0);
  await frame.locator(".ms-viewport").focus();
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => alignment(2)).toBeCloseTo(0, 0);
});

test("reports requested page turns once, with their control reason", async ({ page }) => {
  await page.goto("./page-model.html");
  const frame = page.locator("#frame");
  const navigation = page.locator("#navigation");
  await expect.poll(() => frame.locator(".ms-viewport").evaluate((element) => element.scrollWidth - element.clientWidth)).toBeGreaterThan(0);
  await expect(navigation).toHaveText("");

  await frame.getByRole("button", { name: "Next page" }).click();
  await expect(navigation).toHaveText("arrows:x:0->1;");
  await expect.poll(() => frame.locator(".ms-viewport").evaluate((element) => element.scrollLeft)).toBe(210);
  await page.waitForTimeout(150);
  await expect(navigation).toHaveText("arrows:x:0->1;");

  await dragMarker(page, frame, 1, 2);
  await expect(navigation).toHaveText("arrows:x:0->1;bar:x:1->2;");
});

test("reports a page reached by free scrolling after it settles", async ({ page }) => {
  await page.goto("./page-model.html");
  const viewport = page.locator("#frame .ms-viewport");
  const navigation = page.locator("#navigation");
  await expect.poll(() => viewport.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeGreaterThan(0);
  await viewport.evaluate((element) => { element.scrollLeft = 210; });
  await expect(navigation).toHaveText("scroll:x:0->1;");
});

test("counts a burst of arrow commands before smooth scrolling finishes", async ({ page }) => {
  await page.goto("./page-model.html");
  const frame = page.locator("#frame");
  const navigation = page.locator("#navigation");
  await expect.poll(() => frame.locator(".ms-viewport").evaluate((element) => element.scrollWidth - element.clientWidth)).toBeGreaterThan(0);
  await frame.getByRole("button", { name: "Next page" }).evaluate((button) => {
    (button as HTMLButtonElement).click();
    (button as HTMLButtonElement).click();
  });
  await expect(navigation).toHaveText("arrows:x:0->1;arrows:x:1->2;");
  await expect.poll(() => frame.locator(".ms-viewport").evaluate((element) => element.scrollLeft)).toBe(420);
});

test("passes command reasons through settled slider navigation", async ({ page }) => {
  await page.goto("./page-model.html");
  const viewport = page.locator("#frame .ms-viewport");
  const navigation = page.locator("#navigation");
  await expect.poll(() => viewport.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeGreaterThan(0);

  await page.evaluate(() => (window as any).pageModelScroll.current.scrollToObject(2, { duration: 0, reason: "gamepad" }));
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(210);
  await expect(navigation).toHaveText("gamepad:x:0->1;");

  await page.evaluate(() => (window as any).pageModelScroll.current.pan({ x: 210 }, { duration: 0, reason: "controller" }));
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(420);
  await expect(navigation).toHaveText("gamepad:x:0->1;controller:x:1->2;");
});
