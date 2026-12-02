import { expect, it, vi } from "vitest";
import { component, createApp, store } from "nexus-dom";
import { renderToString } from "nexus-dom/server";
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
  Object.defineProperties(first, {
    clientWidth: { value: 100 },
    scrollWidth: { value: 160 },
  });
  const wheel = new WheelEvent("wheel", { deltaY: 25, cancelable: true, bubbles: true });
  first.dispatchEvent(wheel);
  expect(first.scrollLeft).toBe(25);
  expect(second.scrollLeft).toBe(0);
  expect(wheel.defaultPrevented).toBe(true);
  expect(firstHost.querySelector<HTMLElement>(".ms-objects-wrapper")?.style.width).toBe("160px");
  app.dispose();
});

it("directs reactive collections to the items API", () => {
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
    "Use items and renderItem for a reactive collection",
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

it("keeps previously visited lazy rows mounted while adding new rows", () => {
  const app = createApp();
  const host = document.createElement("div");
  const root = app.render(
    <MorphScroll size={[200, 100]} objects={{ size: [200, 40], gap: 10 }} render="lazy">
      {Array.from({ length: 20 }, (_, index) => <div key={index}>Item {index}</div>)}
    </MorphScroll>,
    host,
    { schedule: "manual" },
  );
  const rows = () => [...host.querySelectorAll<HTMLElement>(".ms-object-box")];
  expect(rows().map((row) => row.getAttribute("ms-child"))).toEqual(["1", "2"]);
  const first = rows()[0];

  const viewport = host.querySelector<HTMLElement>(".ms-viewport")!;
  viewport.scrollTop = 75;
  viewport.dispatchEvent(new Event("scroll"));
  root.flush();
  expect(rows().map((row) => row.getAttribute("ms-child"))).toEqual(["1", "2", "3", "4"]);
  expect(rows()[0]).toBe(first);
  app.dispose();
});

it("keeps lazy store rows by id when their order changes", () => {
  const model = store({
    state: { items: Array.from({ length: 5 }, (_, index) => ({ id: index + 1 })) },
    acts: ({ list }) => ({
      move: () => list("items").move(0, 4),
      remove: () => list("items").remove(4),
    }),
  });
  let move: (() => void) | undefined;
  let remove: (() => void) | undefined;
  const View = component(({ $, acts }) => {
    move = acts.move;
    remove = acts.remove;
    return <MorphScroll size={[200, 100]} objects={{ size: [200, 40], gap: 10 }} render="lazy"
      items={$.items} renderItem={(item) => <span>{item.map((value) => value.id)}</span>} />;
  }, [model]);
  const app = createApp();
  const host = document.createElement("div");
  const root = app.render(<View />, host, { schedule: "manual" });
  const first = host.querySelector<HTMLElement>(".ms-object-box")!;
  const viewport = host.querySelector<HTMLElement>(".ms-viewport")!;
  viewport.scrollTop = 75;
  viewport.dispatchEvent(new Event("scroll"));
  root.flush();
  expect(host.querySelectorAll(".ms-object-box")).toHaveLength(4);

  move?.();
  root.flush();
  expect(host.querySelectorAll(".ms-object-box")).toHaveLength(5);
  expect(first).toHaveProperty("textContent", "1");
  expect([...host.querySelectorAll(".ms-object-box")].slice(-1)[0]).toBe(first);
  remove?.();
  root.flush();
  expect(host.contains(first)).toBe(false);
  app.dispose();
});

it("updates keyed live objects without remounting rows", () => {
  const model = store({
    state: {
      items: [
        { id: 1, title: "One" },
        { id: 2, title: "Two" },
        { id: 3, title: "Three" },
      ],
    },
    acts: ({ list }) => ({
      rename: () => list("items").replace(0, { id: 1, title: "First" }),
      move: () => list("items").move(0, 2),
      append: () => list("items").append({ id: 4, title: "Four" }),
    }),
  });
  let actions: { rename(): void; move(): void; append(): void } | undefined;
  const View = component(
    ({ $, acts }) => {
      actions = acts;
      return (
        <MorphScroll
          size={[200, 100]}
          objects={{ size: [200, 40] }}
          items={$.items}
          renderItem={(item) => <span>{item.map((value) => value.title)}</span>}
        />
      );
    },
    [model],
  );
  const app = createApp();
  const host = document.createElement("div");
  const root = app.render(<View />, host, { schedule: "manual" });
  const row = host.querySelector<HTMLElement>(".ms-object-box")!;
  expect(row.textContent).toBe("One");

  actions!.rename();
  root.flush();
  expect(row.textContent).toBe("First");
  expect(host.querySelector<HTMLElement>(".ms-object-box")).toBe(row);

  actions!.move();
  root.flush();
  expect(row.getAttribute("ms-child")).toBe("3");
  expect(row.style.transform).toBe("translate(0px, 80px)");
  const rows = [...host.querySelectorAll(".ms-object-box")];
  expect(rows[rows.length - 1]).toBe(row);

  actions!.append();
  root.flush();
  expect(host.querySelector<HTMLElement>(".ms-objects-wrapper")?.style.height).toBe("160px");
  expect(host.querySelectorAll(".ms-object-box")).toHaveLength(4);
  app.dispose();
});

it("virtualizes a live store list by stable item id", () => {
  const model = store({
    state: {
      items: Array.from({ length: 100 }, (_, index) => ({
        id: index + 1,
        title: `Item ${index + 1}`,
      })),
    },
    acts: ({ list }) => ({
      move: () => list("items").move(1, 99),
    }),
  });
  let move: (() => void) | undefined;
  const View = component(
    ({ $, acts }) => {
      move = acts.move;
      return (
        <MorphScroll
          size={[200, 100]}
          objects={{ size: [200, 40], gap: 10 }}
          items={$.items}
          renderItem={(item) => <span>{item.map((value) => value.title)}</span>}
          render="virtual"
        />
      );
    },
    [model],
  );
  const app = createApp();
  const host = document.createElement("div");
  const root = app.render(<View />, host, { schedule: "manual" });
  const rows = () => [...host.querySelectorAll<HTMLElement>(".ms-object-box")];
  expect(rows().map((row) => row.textContent)).toEqual(["Item 1", "Item 2"]);

  const retained = rows()[1];
  const viewport = host.querySelector<HTMLElement>(".ms-viewport")!;
  viewport.scrollTop = 75;
  viewport.dispatchEvent(new Event("scroll"));
  root.flush();
  expect(rows().map((row) => row.textContent)).toEqual(["Item 2", "Item 3", "Item 4"]);
  expect(rows()[0]).toBe(retained);

  move?.();
  root.flush();
  expect(rows().map((row) => row.textContent)).toEqual(["Item 3", "Item 4", "Item 5"]);
  expect(retained.isConnected).toBe(false);
  app.dispose();
});

it("hydrates a virtual live list without replacing its object DOM", () => {
  const model = store({
    state: {
      items: [
        { id: "first", title: "First" },
        { id: "second", title: "Second" },
        { id: "third", title: "Third" },
      ],
    },
  });
  const View = component(
    ({ $ }) => (
      <MorphScroll
        size={[200, 80]}
        objects={{ size: [200, 40] }}
        items={$.items}
        renderItem={(item) => <span>{item.map((value) => value.title)}</span>}
        render="virtual"
      />
    ),
    [model],
  );
  const host = document.createElement("div");
  host.innerHTML = renderToString(<View />, { hydration: true });
  const before = [...host.querySelectorAll(".ms-object-box")];
  expect(before.map((row) => row.textContent)).toEqual(["First", "Second"]);

  const app = createApp();
  const root = app.hydrate(<View />, host);
  expect([...host.querySelectorAll(".ms-object-box")]).toEqual(before);
  root.dispose();
  app.dispose();
});

it("requires one slider menu marker per viewport page", () => {
  const app = createApp();
  expect(() => app.render(
    <MorphScroll mode="sliderMenu" direction="x" size={[200, 100]} controls={{ bar: [<span>Only one</span>] }}>
      <article>First</article>
      <article>Second</article>
    </MorphScroll>,
    document.createElement("div"),
  )).toThrow("one marker per page");
  app.dispose();
});

it("accepts the short controls form for a scroll", () => {
  const app = createApp();
  const host = document.createElement("div");
  app.render(<MorphScroll size={100} controls={["wheel", "drag"]}><article>Content</article></MorphScroll>, host);
  expect(host.querySelector<HTMLElement>(".ms-viewport")?.style.cursor).toBe("grab");
  app.dispose();
});

it("rejects object widths that would break viewport page positions", () => {
  const app = createApp();
  expect(() => app.render(
    <MorphScroll mode="slider" direction="x" size={[200, 100]} objects={{ size: [150, "full"] }}>
      <article>First</article>
      <article>Second</article>
    </MorphScroll>,
    document.createElement("div"),
  )).toThrow('viewport pages require objects.size "full" along the scroll axis');
  app.dispose();
});

it("hydrates slider menu markers without replacing their DOM", () => {
  const view = () => (
    <MorphScroll
      mode="sliderMenu"
      direction="x"
      size={[200, 100]}
      controls={{ bar: [<span>First marker</span>, <span>Second marker</span>] }}
    >
      <article>First slide</article>
      <article>Second slide</article>
    </MorphScroll>
  );
  const host = document.createElement("div");
  host.innerHTML = renderToString(view(), { hydration: true });
  const markers = [...host.querySelectorAll(".ms-slider-element")];
  expect(markers.map((marker) => marker.textContent)).toEqual(["First marker", "Second marker"]);

  const app = createApp();
  const root = app.hydrate(view(), host);
  expect([...host.querySelectorAll(".ms-slider-element")]).toEqual(markers);
  root.dispose();
  app.dispose();
});
