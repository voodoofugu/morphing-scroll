import { expect, test } from "@playwright/test";

test("applies wrapper margins and minimum size to real scroll geometry", async ({ page }) => {
  await page.goto("./wrapper.html");
  const fixed = page.locator("#fixed");
  const viewport = fixed.locator(".ms-viewport");
  const wrapper = fixed.locator(".ms-objects-wrapper");
  await expect(wrapper).toHaveCSS("margin", "10px 20px 30px 40px");
  await expect(wrapper).toHaveCSS("width", "140px");
  await expect(fixed.locator(".ms-object-box").first()).toHaveCSS("width", "140px");
  await expect.poll(() => fixed.locator(".ms-object-box").first().evaluate((element) =>
    element.getBoundingClientRect().top - element.closest(".ms-viewport")!.getBoundingClientRect().top)).toBe(10);
  await page.evaluate(() => (window as any).wrapperFixed.current.scrollToObject(2, { duration: 0 }));
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBe(50);

  const minimum = page.locator("#minimum");
  await expect.poll(() => minimum.locator(".ms-objects-wrapper").evaluate((element) => element.getBoundingClientRect().height)).toBe(80);
  await expect.poll(() => minimum.locator(".ms-viewport").evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0);
});

test("centers short content and keeps long content reachable", async ({ page }) => {
  await page.goto("./wrapper.html");
  const center = page.locator("#center");
  const offset = await center.locator(".ms-object-box").first().evaluate((element) => {
    const box = element.getBoundingClientRect();
    const viewport = element.closest(".ms-viewport")!.getBoundingClientRect();
    return [box.left - viewport.left, box.top - viewport.top];
  });
  expect(offset).toEqual([50, 75]);

  const paired = page.locator("#paired .ms-object-box").first();
  const pairedOffset = await paired.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const viewport = element.closest(".ms-viewport")!.getBoundingClientRect();
    return [box.left - viewport.left, box.top - viewport.top];
  });
  expect(pairedOffset).toEqual([200, 75]);

  const long = page.locator("#long .ms-viewport");
  await expect.poll(() => long.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(100);
  await long.evaluate((element) => { element.scrollTop = 100; });
  await expect(long).toHaveJSProperty("scrollTop", 100);
});

test("uses the margin in virtual object commands and measured page stops", async ({ page }) => {
  await page.goto("./wrapper.html");
  const virtual = page.locator("#virtual");
  await page.evaluate(() => (window as any).wrapperVirtual.current.scrollToObject(20, { duration: 0 }));
  await expect.poll(() => virtual.locator(".ms-viewport").evaluate((element) => element.scrollTop)).toBe(970);
  await expect(virtual.locator('.ms-object-box[ms-child="20"]')).toBeVisible();

  const objectPage = page.locator("#object-page");
  const alignment = (index: number) => objectPage.evaluate((element, value) => {
    const viewport = element.querySelector(".ms-viewport")!.getBoundingClientRect();
    const box = element.querySelectorAll(".ms-object-box")[value].getBoundingClientRect();
    return box.left + box.width / 2 - (viewport.left + viewport.width / 2);
  }, index);
  await expect.poll(() => alignment(0)).toBeCloseTo(0, 0);
  await page.evaluate(() => (window as any).wrapperPage.current.scrollToObject(3, { duration: 0 }));
  await expect.poll(() => alignment(2)).toBeCloseTo(0, 0);

  const rightPage = page.locator("#right-page");
  const rightAlignment = (index: number) => rightPage.evaluate((element, value) => {
    const viewport = element.querySelector(".ms-viewport")!.getBoundingClientRect();
    const box = element.querySelectorAll(".ms-object-box")[value].getBoundingClientRect();
    return box.left + box.width / 2 - (viewport.left + viewport.width / 2);
  }, index);
  await expect.poll(() => rightAlignment(0)).toBeCloseTo(0, 0);
  await page.evaluate(() => (window as any).wrapperRightPage.current.scrollToObject(3, { duration: 0 }));
  await expect.poll(() => rightAlignment(2)).toBeCloseTo(0, 0);
});

test("includes the wrapper margin in viewport page targets", async ({ page }) => {
  await page.goto("./wrapper.html");
  const root = page.locator("#viewport-page");
  const viewport = root.locator(".ms-viewport");
  await page.evaluate(() => (window as any).wrapperViewportPage.current.step("right"));
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBe(320);
  await expect.poll(() => root.locator(".ms-object-box").nth(1).evaluate((element) =>
    element.getBoundingClientRect().left - element.closest(".ms-viewport")!.getBoundingClientRect().left)).toBe(0);
});
