import { expect, test } from "@playwright/test";

test("reserves horizontal arrow strips and turns viewport pages", async ({ page }) => {
  await page.goto("./arrow-space.html");
  const root = page.locator("#horizontal");
  const viewport = root.locator(".ms-viewport");
  await expect(viewport).toHaveJSProperty("clientWidth", 220);
  const edge = await root.evaluate((element) => {
    const outer = element.querySelector("[morph-scroll]")!.getBoundingClientRect();
    const view = element.querySelector(".ms-viewport")!.getBoundingClientRect();
    return [view.left - outer.left, outer.right - view.right];
  });
  expect(edge).toEqual([40, 40]);
  await root.getByRole("button", { name: "Next page" }).click();
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(220);
});

test("keeps logical arrow order from the right and reserves vertical strips", async ({ page }) => {
  await page.goto("./arrow-space.html");
  const right = page.locator("#right");
  const rightView = right.locator(".ms-viewport");
  await expect.poll(() => rightView.evaluate((element) => element.scrollLeft)).toBe(440);
  await right.getByRole("button", { name: "Next page" }).click();
  await expect.poll(() => rightView.evaluate((element) => element.scrollLeft)).toBe(220);

  const vertical = page.locator("#vertical");
  const verticalView = vertical.locator(".ms-viewport");
  await expect(verticalView).toHaveJSProperty("clientHeight", 180);
  const top = await vertical.evaluate((element) => element.querySelector(".ms-viewport")!.getBoundingClientRect().top - element.querySelector("[morph-scroll]")!.getBoundingClientRect().top);
  expect(top).toBe(30);
  await vertical.getByRole("button", { name: "Next page" }).click();
  await expect.poll(() => verticalView.evaluate((element) => element.scrollTop)).toBe(180);
});

test("recalculates the reserved viewport after host resize", async ({ page }) => {
  await page.goto("./arrow-space.html");
  const root = page.locator("#responsive");
  const viewport = root.locator(".ms-viewport");
  await expect(viewport).toHaveJSProperty("clientWidth", 220);
  await root.evaluate((element) => { (element as HTMLElement).style.width = "400px"; });
  await expect(viewport).toHaveJSProperty("clientWidth", 320);
  await root.getByRole("button", { name: "Next page" }).click();
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(320);
});
