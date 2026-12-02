import { expect, it } from "vitest";
import { VariableAxisLayout } from "../src/variableAxisLayout.js";

it("keeps later offsets and visible ranges correct as sparse objects are measured", () => {
  const layout = new VariableAxisLayout(4, 50, 10);
  expect(layout.total()).toBe(230);
  expect(layout.range(0, 100)).toEqual([0, 2]);

  expect(layout.setSize(1, 120)).toBe(true);
  expect(layout.offset(2)).toBe(190);
  expect(layout.total()).toBe(300);
  expect(layout.range(75, 100)).toEqual([1, 2]);
  expect(layout.range(180, 100)).toEqual([1, 4]);
});
