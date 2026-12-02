import { expect, test } from "@playwright/test";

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
