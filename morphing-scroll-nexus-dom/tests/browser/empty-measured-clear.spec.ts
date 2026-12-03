import { expect, test } from "@playwright/test";

for (const kind of ["static", "live"] as const) {
  test(`clears an empty ${kind} measured window and keeps later offsets`, async ({ page }) => {
    await page.goto("./empty-measured-clear.html");
    const root = page.locator(`#${kind}`);
    const wrapper = root.locator(".ms-objects-wrapper");
    const rows = root.locator(".ms-object-box");
    await expect(rows.first()).toHaveText("a");
    await page.evaluate((name) => (window as any)[name].current.scrollToObject("c", { duration: 0 }),
      kind === "static" ? "measuredClearStatic" : "measuredClearLive");
    await expect(rows.last()).toHaveText("c");
    await expect.poll(() => wrapper.evaluate((element) => element.getBoundingClientRect().height)).toBe(200);
    await expect.poll(() => rows.last().evaluate((element) => element.style.transform)).toBe("translate(0px, 140px)");
  });
}

test("clears natural-height static and live lists without windowing", async ({ page }) => {
  await page.goto("./empty-measured-clear.html?plain");
  for (const kind of ["static", "live"]) {
    const root = page.locator(`#${kind}`);
    await expect(root.locator(".ms-object-box")).toHaveText(["a", "b", "c"]);
    await expect.poll(() => root.locator(".ms-objects-wrapper").evaluate((element) => element.getBoundingClientRect().height)).toBe(200);
  }
});
