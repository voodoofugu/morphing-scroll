import { expect, it, vi } from "vitest";
import { component, createApp, store } from "nexus-dom";
import { MorphScroll } from "../src/index.js";

it("places fixed-size objects using the shared layout algorithm", () => {
  const app = createApp();
  const host = document.createElement("div");
  app.render(
    <MorphScroll size={[200, 100]} objects={{ size: [200, 40], gap: 10 }}>
      <span>A</span>
      <span>B</span>
      <span>C</span>
    </MorphScroll>,
    host,
  );

  const wrapper = host.querySelector<HTMLElement>(".ms-objects-wrapper");
  const boxes = [...host.querySelectorAll<HTMLElement>(".ms-object-box")];
  expect(wrapper?.style.height).toBe("140px");
  expect(boxes.map((box) => box.style.transform)).toEqual([
    "translate(0px, 0px)",
    "translate(0px, 50px)",
    "translate(0px, 100px)",
  ]);
  expect(boxes.map((box) => box.textContent)).toEqual(["A", "B", "C"]);
  app.dispose();
});

it("retains scroll position through a tracked parent update", () => {
  const parent = store({ state: { label: "before" } });
  const onScrollPosition = vi.fn();
  const Parent = component(
    ({ $, state }) => (
      <section>
        <span>{state.label}</span>
        <MorphScroll
          size={[200, 100]}
          objects={{ size: [200, 40] }}
          onScrollPosition={onScrollPosition}
        >
          <div>A</div>
          <div>B</div>
          <div>C</div>
        </MorphScroll>
        <button onClick={() => $.label.set("after")}>Update</button>
      </section>
    ),
    [parent],
  );
  const app = createApp();
  const host = document.createElement("div");
  const root = app.render(<Parent />, host, { schedule: "manual" });
  const initialViewport = host.querySelector<HTMLElement>(".ms-viewport")!;
  initialViewport.scrollTop = 35;
  initialViewport.dispatchEvent(new Event("scroll"));
  expect(onScrollPosition).toHaveBeenLastCalledWith(0, 35, { x: 0, y: 0 }, { x: 0, y: 0 });

  host.querySelector("button")?.click();
  root.flush();
  expect(host.querySelector("span")?.textContent).toBe("after");
  expect(host.querySelector<HTMLElement>(".ms-viewport")?.scrollTop).toBe(35);
  app.dispose();
});

it("keeps two horizontal scrolls independent and maps a vertical wheel", () => {
  const app = createApp();
  const firstHost = document.createElement("div");
  const secondHost = document.createElement("div");
  app.render(
    <MorphScroll direction="x" size={[100, 50]} objects={{ size: [80, 50] }}>
      <span>A</span>
      <span>B</span>
    </MorphScroll>,
    firstHost,
  );
  app.render(
    <MorphScroll direction="x" size={[100, 50]} objects={{ size: [80, 50] }}>
      <span>C</span>
      <span>D</span>
    </MorphScroll>,
    secondHost,
  );

  const first = firstHost.querySelector<HTMLElement>(".ms-viewport")!;
  const second = secondHost.querySelector<HTMLElement>(".ms-viewport")!;
  const wheel = new WheelEvent("wheel", { deltaY: 25, cancelable: true, bubbles: true });
  first.dispatchEvent(wheel);
  expect(first.scrollLeft).toBe(25);
  expect(second.scrollLeft).toBe(0);
  expect(wheel.defaultPrevented).toBe(true);
  expect(firstHost.querySelector<HTMLElement>(".ms-objects-wrapper")?.style.width).toBe("160px");
  app.dispose();
});

it("reports reactive collections until scroll-object reconciliation is implemented", () => {
  const items = store({ state: { items: [{ id: 1, title: "First" }] } });
  const View = component(
    ({ $ }) => (
      <MorphScroll size={100} objects={{ size: 40 }}>
        {$.items.each((item) => <div>{item.title}</div>)}
      </MorphScroll>
    ),
    [items],
  );
  const app = createApp();
  expect(() => app.render(<View />, document.createElement("div"))).toThrow(
    "MorphScroll currently accepts static JSX objects only",
  );
  app.dispose();
});

it("keeps overlapping virtual rows mounted as the window moves", () => {
  const app = createApp();
  const host = document.createElement("div");
  const root = app.render(
    <MorphScroll size={[200, 100]} objects={{ size: [200, 40], gap: 10 }} render="virtual">
      {Array.from({ length: 100 }, (_, index) => <div key={index}>Item {index}</div>)}
    </MorphScroll>,
    host,
    { schedule: "manual" },
  );
  const rows = () => [...host.querySelectorAll<HTMLElement>(".ms-object-box")];
  expect(rows().map((row) => row.getAttribute("ms-child"))).toEqual(["1", "2"]);
  const retained = rows()[1];

  const viewport = host.querySelector<HTMLElement>(".ms-viewport")!;
  viewport.scrollTop = 75;
  viewport.dispatchEvent(new Event("scroll"));
  root.flush();
  expect(rows().map((row) => row.getAttribute("ms-child"))).toEqual(["2", "3", "4"]);
  expect(rows()[0]).toBe(retained);
  expect(host.querySelector<HTMLElement>(".ms-objects-wrapper")?.style.height).toBe("4990px");
  app.dispose();
});
