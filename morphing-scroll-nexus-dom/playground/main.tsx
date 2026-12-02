import { component, createApp, store } from "nexus-dom";
import { IntersectionTracker, MorphScroll, ResizeTracker } from "../src/index.js";
import "./style.css";

const ROW_COUNT = 1_000;
const initialItems = Array.from({ length: ROW_COUNT }, (_, index) => ({
  id: index + 1,
  title: `Object ${String(index + 1).padStart(4, "0")}`,
}));

const list = store({
  state: { items: initialItems, nextId: ROW_COUNT + 1 },
  acts: ({ get, set }) => ({
    prepend() {
      const id = get("nextId");
      set({ items: [{ id, title: `Added ${id}` }, ...get("items")], nextId: id + 1 });
    },
    reverse() {
      set({ items: [...get("items")].reverse() });
    },
    rename() {
      const items = get("items");
      if (!items.length) return;
      set({ items: [{ ...items[0], title: `${items[0].title} · edited` }, ...items.slice(1)] });
    },
    remove() {
      set({ items: get("items").slice(1) });
    },
    reset() {
      set({ items: initialItems, nextId: ROW_COUNT + 1 });
    },
  }),
});

const observations = store({
  state: { width: 0, height: 0, visible: false },
  acts: ({ set }) => ({
    resize(rect: Partial<DOMRectReadOnly>) {
      set({ width: Math.round(rect.width ?? 0), height: Math.round(rect.height ?? 0) });
    },
    intersect(entry: IntersectionObserverEntry) {
      set({ visible: entry.isIntersecting });
    },
  }),
});

const notes = store({
  state: {
    items: [
      { id: 1, title: "Short note", detail: "One line." },
      { id: 2, title: "Long note", detail: "This text is longer and should wrap naturally across several lines when the viewport gets narrow. It must not overlap the next object." },
      { id: 3, title: "Another note", detail: "A separate object after the long one." },
    ],
    nextId: 4,
  },
  acts: ({ get, set }) => ({
    append() {
      const id = get("nextId");
      set({
        items: [...get("items"), { id, title: `Note ${id}`, detail: "Appended without remounting earlier objects." }],
        nextId: id + 1,
      });
    },
  }),
});

const LiveList = component(
  ({ $, acts }) => (
    <section className="panel" id="live-list">
      <div className="panel__heading">
        <div>
          <p className="eyebrow">Reactive store · virtual rendering</p>
          <h2>One thousand keyed objects</h2>
          <p>Scroll, edit, reorder, and check that visible rows keep their DOM nodes.</p>
        </div>
        <output id="list-count">{$.items.map((items) => `${items.length} objects`)}</output>
      </div>
      <div className="toolbar">
        <button id="prepend" onClick={acts.prepend}>Prepend</button>
        <button id="rename" onClick={acts.rename}>Rename first</button>
        <button id="reverse" onClick={acts.reverse}>Reverse</button>
        <button id="remove" onClick={acts.remove}>Remove first</button>
        <button id="reset" onClick={acts.reset}>Reset</button>
      </div>
      <div className="scroll-frame" id="live-frame">
        <MorphScroll
          className="demo-scroll"
          size="auto"
          objects={{ size: ["full", 52], gap: 8 }}
          items={$.items}
          renderItem={(item, index) => (
            <div className="object">
              <span className="object__index">{index.map((value) => String(value + 1).padStart(4, "0"))}</span>
              <strong>{item.map((value) => value.title)}</strong>
              <span className="object__id">{item.map((value) => `id ${value.id}`)}</span>
            </div>
          )}
          render={{ mode: "virtual", rootMargin: 52 }}
        />
      </div>
    </section>
  ),
  [list],
);

const TrackerDemo = component(
  ({ $, acts }) => (
    <section className="panel" id="trackers">
      <p className="eyebrow">Observer lifecycle</p>
      <h2>Trackers</h2>
      <ResizeTracker className="tracker" style={{ width: "100%", height: "auto" }} onResize={acts.resize}>
        <IntersectionTracker onIntersection={acts.intersect}>
          <p>Resize the browser and scroll this card in and out of view.</p>
        </IntersectionTracker>
      </ResizeTracker>
      <output id="tracker-size">{$.width.map((width) => `${width}px`)} × {$.height.map((height) => `${height}px`)}</output>
      <output id="tracker-visible">{$.visible.map((visible) => visible ? "Visible" : "Outside viewport")}</output>
    </section>
  ),
  [observations],
);

const FlowList = component(
  ({ $, acts }) => (
    <section className="panel" id="flow-list">
      <p className="eyebrow">Reactive store · natural heights</p>
      <h2>Objects of different sizes</h2>
      <p>Resize the browser, then append a note. Existing objects stay mounted.</p>
      <div className="toolbar"><button id="append-note" onClick={acts.append}>Append note</button></div>
      <div className="scroll-frame">
        <MorphScroll className="demo-scroll" size="auto" objects={{ size: ["full", "auto"], gap: 8 }} items={$.items} renderItem={(item) => (
          <article className="note">
            <h3>{item.map((value) => value.title)}</h3>
            <p>{item.map((value) => value.detail)}</p>
          </article>
        )} />
      </div>
    </section>
  ),
  [notes],
);

createApp(
  <main>
    <header className="intro">
      <p className="eyebrow">morphing-scroll-nexus-dom · local playground</p>
      <h1>Scroll under test</h1>
      <p>This page runs on the local <code>nexus-dom</code> build. Every example uses the new renderer.</p>
    </header>
    <div className="grid">
      <LiveList />
      <section className="panel" id="horizontal">
        <p className="eyebrow">Horizontal · native scroll</p>
        <h2>Wheel across cards</h2>
        <p>A vertical wheel should move this rail horizontally.</p>
        <div className="scroll-frame">
          <MorphScroll className="demo-scroll" direction="x" size="auto" objects={{ size: [220, "full"], gap: 16 }}>
            {Array.from({ length: 12 }, (_, index) => (
              <article className="card" key={index}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <h3>Card {index + 1}</h3>
              </article>
            ))}
          </MorphScroll>
        </div>
      </section>
      <section className="panel" id="measured">
        <p className="eyebrow">First-child measurement · responsive cards</p>
        <h2>Measured timeline</h2>
        <p>The first card defines every cell. Resize the frame to recalculate its step.</p>
        <div className="scroll-frame timeline-frame" id="timeline-frame">
          <MorphScroll
            className="demo-scroll"
            direction="x"
            mode="slider"
            pages={{ basis: "object", align: "center" }}
            controls={{ arrows: true }}
            size="auto"
            objects={{ size: ["firstChild", "firstChild"], gap: 16 }}
          >
            {Array.from({ length: 7 }, (_, index) => (
              <article className="timeline-card" key={index}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <h3>Chapter {index + 1}</h3>
                <p>A card sized from its container.</p>
              </article>
            ))}
          </MorphScroll>
        </div>
      </section>
      <section className="panel menu-panel" id="slider-menu">
        <p className="eyebrow">Viewport pages · slider menu</p>
        <h2>Choose a project</h2>
        <p>Markers, arrows, and keys share the same page stops.</p>
        <div className="scroll-frame menu-frame" id="menu-frame">
          <MorphScroll
            className="demo-scroll"
            direction="x"
            mode="sliderMenu"
            size="auto"
            controls={{
              drag: true,
              arrows: { element: <span className="menu-arrow-icon">➜</span>, size: 44 },
              bar: {
                element: ["Nexus DOM", "Morphing Scroll", "Styled Atom", "Keytask"].map((name) => <span>{name}</span>),
                edgeGap: -44,
              },
            }}
          >
            {["Nexus DOM", "Morphing Scroll", "Styled Atom", "Keytask"].map((name, index) => (
              <article className="menu-slide" key={name}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <h3>{name}</h3>
                <p>A viewport-sized page.</p>
              </article>
            ))}
          </MorphScroll>
        </div>
      </section>
      <section className="panel" id="static-virtual">
        <p className="eyebrow">Static JSX · virtual rendering</p>
        <h2>Mount only nearby objects</h2>
        <p>Inspect the DOM while scrolling through 500 static nodes.</p>
        <div className="scroll-frame">
          <MorphScroll className="demo-scroll" size="auto" objects={{ size: ["full", 52], gap: 8 }} render="virtual">
            {Array.from({ length: 500 }, (_, index) => <div className="object" key={index}>Static object {index + 1}</div>)}
          </MorphScroll>
        </div>
      </section>
      <section className="panel" id="natural-content">
        <p className="eyebrow">Natural object height · page content</p>
        <h2>One long object</h2>
        <p>The default object size fills the width and takes its height from content.</p>
        <div className="scroll-frame">
          <MorphScroll className="demo-scroll" size="auto" controls={{ bar: { element: <span className="demo-thumb" />, edgeGap: 6, trackGap: 8, thumbMinSize: 32 } }}>
            <article className="long-object">
              {Array.from({ length: 16 }, (_, index) => (
                <p key={index}><strong>{String(index + 1).padStart(2, "0")}</strong> A section of flowing content with its own natural height.</p>
              ))}
            </article>
          </MorphScroll>
        </div>
      </section>
      <FlowList />
      <TrackerDemo />
    </div>
  </main>,
  "#app",
);
