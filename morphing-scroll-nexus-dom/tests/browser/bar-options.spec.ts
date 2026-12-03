import { expect, test } from "@playwright/test";

test("places reversed bars on the opposite physical side", async ({ page }) => {
  await page.goto("./bar-options.html");
  const y = await page.locator("#vertical").evaluate((root) => {
    const outer = root.querySelector("[morph-scroll]")!.getBoundingClientRect();
    const bar = root.querySelector(".ms-bar")!.getBoundingClientRect();
    return bar.left - outer.left;
  });
  expect(y).toBe(6);
  const right = await page.locator("#right").evaluate((root) => {
    const outer = root.querySelector("[morph-scroll]")!.getBoundingClientRect();
    const bar = root.querySelector(".ms-bar")!.getBoundingClientRect();
    return outer.right - bar.right;
  });
  expect(right).toBe(6);
  const x = await page.locator("#horizontal").evaluate((root) => {
    const outer = root.querySelector("[morph-scroll]")!.getBoundingClientRect();
    const bar = root.querySelector(".ms-bar")!.getBoundingClientRect();
    return bar.top - outer.top;
  });
  expect(x).toBe(6);
});

test("reports hover and scroll visibility without styling the bar", async ({ page }) => {
  await page.goto("./bar-options.html");
  const root = page.locator("#hover [morph-scroll]");
  const bar = root.locator(".ms-bar");
  await expect(bar).toHaveCSS("--ms-bar-visibility", "0");
  await root.hover();
  await expect(bar).toHaveCSS("--ms-bar-visibility", "1");
  await expect(bar).toHaveClass(/ms-hover/);
  await page.mouse.move(0, 0);
  await expect(bar).toHaveCSS("--ms-bar-visibility", "0");
  await root.locator(".ms-viewport").evaluate((element) => { element.scrollTop = 90; });
  await expect(bar).toHaveCSS("--ms-bar-visibility", "1");
  await expect.poll(() => bar.evaluate((element) => getComputedStyle(element).getPropertyValue("--ms-bar-visibility"))).toBe("0");
});

test("places slider markers above horizontal content and supports hover signals", async ({ page }) => {
  await page.goto("./bar-options.html");
  const root = page.locator("#markers [morph-scroll]");
  const markers = root.locator(".ms-slider");
  const top = await root.evaluate((element) => element.querySelector(".ms-slider")!.getBoundingClientRect().top - element.getBoundingClientRect().top);
  expect(top).toBe(5);
  await expect(markers).toHaveCSS("--ms-bar-visibility", "0");
  await root.hover();
  await expect(markers).toHaveCSS("--ms-bar-visibility", "1");
  await root.getByRole("button", { name: "Go to page 2" }).click();
  await expect.poll(() => root.locator(".ms-viewport").evaluate((element) => element.scrollLeft)).toBe(180);
  const vertical = page.locator("#vertical-markers [morph-scroll]");
  const left = await vertical.evaluate((element) => element.querySelector(".ms-slider")!.getBoundingClientRect().left - element.getBoundingClientRect().left);
  expect(left).toBe(5);
});
