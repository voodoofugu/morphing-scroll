import { expect, test } from "@playwright/test";

const positions = (root: import("@playwright/test").Locator) => root.locator(".ms-object-box").evaluateAll((boxes) =>
  boxes.map((box) => { const rect = box.getBoundingClientRect(); return [rect.left, rect.top]; }));

test("places and aligns numeric rows, including fromRight", async ({ page }) => {
  await page.goto("./grid.html");
  const rows = page.locator("#rows");
  await expect(rows.locator(".ms-object-box")).toHaveCount(5);
  const actual = await positions(rows);
  expect(actual[1][0] - actual[0][0]).toBe(100);
  expect(actual[2][1] - actual[0][1]).toBe(60);
  expect(actual[4][0] - actual[2][0]).toBe(50);
  const right = await positions(page.locator("#right"));
  expect(right[0][0] - right[1][0]).toBe(100);
  expect(right[2][1] - right[0][1]).toBe(60);
});

test("virtualizes numeric columns and reaches distant objects", async ({ page }) => {
  await page.goto("./grid.html");
  const root = page.locator("#virtual");
  expect(await root.locator(".ms-object-box").count()).toBeLessThan(20);
  await page.evaluate(() => (window as any).gridVirtual.current.scrollToObject(80, { duration: 0 }));
  await expect(root.locator('.ms-object-box[ms-child="80"]')).toBeVisible();
  expect(await root.locator(".ms-object-box").count()).toBeLessThan(20);
});

test("updates numeric live grid after append", async ({ page }) => {
  await page.goto("./grid.html");
  const root = page.locator("#live");
  await expect(root.locator(".ms-object-box")).toHaveCount(10);
  await root.getByRole("button", { name: "Append" }).click();
  await expect(root.locator(".ms-object-box")).toHaveCount(11);
  await expect(root.locator('.ms-object-box[ms-child="11"]')).toContainText("item-10");
});

test("reflows columns on resize and lays out horizontal rows", async ({ page }) => {
  await page.goto("./grid.html");
  const responsive = page.locator("#responsive");
  await expect.poll(async () => { const p = await positions(responsive); return p[2][1] - p[0][1]; }).toBe(0);
  await responsive.evaluate((element) => { (element as HTMLElement).style.width = "200px"; });
  await expect.poll(async () => { const p = await positions(responsive); return p[2][1] - p[0][1]; }).toBe(60);
  const horizontal = await positions(page.locator("#horizontal"));
  expect(horizontal[1][0] - horizontal[0][0]).toBe(80);
  expect(horizontal[4][1] - horizontal[0][1]).toBe(60);
});

test("moves focus to geometric neighbours in a grid", async ({ page }) => {
  await page.goto("./grid.html");
  const rows = page.locator("#rows");
  const focus = async (side: string, child: number) => {
    await page.evaluate((value) => (window as any).gridRows.current.moveFocus(value), side);
    await expect(rows.locator(`.ms-object-box[ms-child="${child}"]`)).toBeFocused();
  };
  await focus("right", 1);
  await focus("right", 2);
  await focus("bottom", 4);
  await focus("left", 3);
  await focus("top", 1);

  const virtual = page.locator("#virtual");
  await page.evaluate(() => (window as any).gridVirtual.current.scrollToObject(80, { duration: 0 }));
  await expect(virtual.locator('.ms-object-box[ms-child="80"]')).toBeVisible();
  await virtual.locator('.ms-object-box[ms-child="80"]').evaluate((element) => { (element as HTMLElement).tabIndex = -1; (element as HTMLElement).focus(); });
  await page.evaluate(() => (window as any).gridVirtual.current.moveFocus("bottom"));
  await expect(virtual.locator('.ms-object-box[ms-child="81"]')).toBeFocused();
  await page.evaluate(() => (window as any).gridVirtual.current.moveFocus("left"));
  await expect(virtual.locator('.ms-object-box[ms-child="31"]')).toBeFocused();

  const right = page.locator("#right");
  await page.evaluate(() => (window as any).gridRight.current.moveFocus("left"));
  await expect(right.locator('.ms-object-box[ms-child="1"]')).toBeFocused();
  await page.evaluate(() => (window as any).gridRight.current.moveFocus("left"));
  await expect(right.locator('.ms-object-box[ms-child="2"]')).toBeFocused();

  const horizontal = page.locator("#horizontal");
  await page.evaluate(() => (window as any).gridHorizontal.current.moveFocus("right"));
  await expect(horizontal.locator('.ms-object-box[ms-child="1"]')).toBeFocused();
  await page.evaluate(() => (window as any).gridHorizontal.current.moveFocus("bottom"));
  await expect(horizontal.locator('.ms-object-box[ms-child="5"]')).toBeFocused();
});
