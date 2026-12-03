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
