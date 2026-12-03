import { expect, test } from "@playwright/test";

test("renders one custom edge node on top and bottom with the right orientation", async ({ page }) => {
  await page.goto("./edge.html");
  const root = page.locator("#vertical");
  await expect(root.locator(".edge-art")).toHaveCount(2);
  const sizes = await root.locator(".ms-edge").evaluateAll((edges) => edges.map((edge) => {
    const outer = edge.getBoundingClientRect();
    const inner = edge.querySelector(".ms-edge-inner")!.getBoundingClientRect();
    return [outer.width, outer.height, inner.width, inner.height];
  }));
  expect(sizes).toEqual([[200, 20, 200, 20], [200, 20, 200, 20]]);
  await expect(root.locator(".ms-edge.ms-top")).toHaveClass(/ms-disabled/);
  await expect(root.locator(".ms-edge.ms-bottom")).toHaveCSS("--ms-edge-visibility", "1");
  await expect(root.locator(".ms-edge.ms-bottom .ms-edge-inner")).toHaveCSS("transform", "matrix(-1, 0, 0, -1, 0, 0)");
  await root.locator(".ms-viewport").evaluate((element) => { element.scrollTop = element.scrollHeight; });
  await expect(root.locator(".ms-edge.ms-top")).toHaveCSS("--ms-edge-visibility", "1");
  await expect(root.locator(".ms-edge.ms-bottom")).toHaveClass(/ms-disabled/);
});

test("mirrors side edges from the right and swaps inner dimensions", async ({ page }) => {
  await page.goto("./edge.html");
  const root = page.locator("#horizontal");
  const sides = await root.locator(".ms-edge").evaluateAll((edges) => edges.map((edge) => edge.classList.item(1)));
  expect(sides).toEqual(["ms-right", "ms-left"]);
  const sizes = await root.locator(".ms-edge").evaluateAll((edges) => edges.map((edge) => {
    const outer = edge.getBoundingClientRect();
    const inner = edge.querySelector(".ms-edge-inner")!.getBoundingClientRect();
    return [outer.width, outer.height, inner.width, inner.height];
  }));
  expect(sizes).toEqual([[24, 100, 24, 100], [24, 100, 24, 100]]);
  await expect(root.locator(".ms-edge.ms-right")).toHaveCSS("--ms-edge-visibility", "0");
  await root.locator(".ms-viewport").evaluate((element) => { element.scrollLeft = 0; });
  await expect(root.locator(".ms-edge.ms-right")).toHaveCSS("--ms-edge-visibility", "1");
  await expect(root.locator(".ms-edge.ms-left")).toHaveCSS("--ms-edge-visibility", "0");
});

test("accepts bare edges and a JSX node without a prescribed thickness", async ({ page }) => {
  await page.goto("./edge.html");
  await expect(page.locator("#bare .ms-edge")).toHaveCount(2);
  await expect(page.locator("#bare .ms-edge-inner")).toHaveCount(2);
  await expect(page.locator("#node .ms-edge-inner span")).toHaveCount(2);
});
