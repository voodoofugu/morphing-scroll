import { expect, test } from "@playwright/test";

test("measures variable-height virtual objects and repositions later rows", async ({ page }) => {
  await page.goto("./variable.html");
  const viewport = page.locator(".ms-viewport");
  const wrapper = page.locator(".ms-objects-wrapper");
  const rows = page.locator(".ms-object-box");
  await expect.poll(() => rows.count()).toBe(2);
  await expect.poll(() => wrapper.evaluate((element) => element.getBoundingClientRect().height)).toBe(290);
  const second = await rows.nth(1).elementHandle();

  await viewport.evaluate((element) => { element.scrollTop = 75; });
  await expect(rows).toHaveCount(1);
  expect(await rows.first().evaluate((element, previous) => element === previous, second)).toBe(true);

  await viewport.evaluate((element) => { element.scrollTop = 180; });
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toHaveAttribute("ms-child", "3");
  await expect.poll(() => rows.nth(1).evaluate((element) => element.style.transform)).toBe("translate(0px, 250px)");
  await expect.poll(() => wrapper.evaluate((element) => element.getBoundingClientRect().height)).toBe(340);

  await viewport.evaluate((element) => { element.scrollTop = 210; });
  await expect(rows).toHaveCount(2);
  await rows.first().locator("article").evaluate((element) => { (element as HTMLElement).style.height = "100px"; });
  await expect.poll(() => wrapper.evaluate((element) => element.getBoundingClientRect().height)).toBe(380);
  const fourth = page.locator('.ms-object-box[ms-child="4"]');
  await expect(fourth).toBeVisible();
  await expect.poll(() => fourth.evaluate((element) => element.style.transform)).toBe("translate(0px, 290px)");
});

test("keeps the visible object anchored when an earlier lazy object grows", async ({ page }) => {
  await page.goto("./variable.html?lazy");
  const viewport = page.locator(".ms-viewport");
  const rows = page.locator(".ms-object-box");
  await expect.poll(() => page.locator(".ms-objects-wrapper").evaluate((element) => element.getBoundingClientRect().height)).toBe(290);
  await viewport.evaluate((element) => { element.scrollTop = 180; });
  await expect(rows).toHaveCount(4);
  await expect(viewport).toHaveJSProperty("scrollTop", 180);

  await page.locator('.ms-object-box[ms-child="1"] article').evaluate((element) => { (element as HTMLElement).style.height = "80px"; });
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBe(220);
  await expect.poll(() => page.locator('.ms-object-box[ms-child="3"]').evaluate((element) => element.style.transform)).toBe("translate(0px, 220px)");
});
