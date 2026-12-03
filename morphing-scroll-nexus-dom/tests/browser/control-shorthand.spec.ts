import { expect, test } from "@playwright/test";

test("uses a native bar and a direct JSX arrow node", async ({ page }) => {
  await page.goto("./control-shorthand.html");
  const scroll = page.locator("#scroll");
  const slider = page.locator("#slider");
  await expect(scroll.locator(".ms-bar")).toHaveCount(0);
  await expect(scroll.locator(".ms-viewport")).toHaveCSS("scrollbar-width", "auto");
  await expect(slider.locator(".ms-slider")).toHaveCount(0);
  await expect(slider.locator(".ms-viewport")).toHaveCSS("overflow-x", "auto");
  await expect(slider.locator(".ms-arrows .ms-arrow-icon b")).toHaveCount(2);
  await slider.getByRole("button", { name: "Next page" }).click();
  await expect.poll(() => slider.locator(".ms-viewport").evaluate((element) => element.scrollLeft)).toBe(200);
});
