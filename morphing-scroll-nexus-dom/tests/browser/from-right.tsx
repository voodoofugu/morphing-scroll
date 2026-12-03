import { component, createApp, store } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "../../src/index.js";

const fixed = { current: null as MorphScrollHandle | null };
const virtual = { current: null as MorphScrollHandle | null };
const slider = { current: null as MorphScrollHandle | null };
const responsive = { current: null as MorphScrollHandle | null };
const measured = { current: null as MorphScrollHandle | null };
const variable = { current: null as MorphScrollHandle | null };
const live = { current: null as MorphScrollHandle | null };
Object.assign(window, { fixed, virtual, slider, responsive, measured, variable, live });

const liveList = store({
  state: { items: Array.from({ length: 4 }, (_, id) => ({ id })) },
  acts: ({ list }) => ({ append: () => list("items").append({ id: Date.now() }) }),
});

const LiveList = component(
  ({ $, acts }) => (
    <div id="live">
      <MorphScroll ref={live} direction="x" fromRight size={[160, 80]} objects={{ size: [80, 80], gap: 10 }}
        items={$.items} renderItem={(item) => <span>{item.map((value) => value.id)}</span>} />
      <button id="append-live" onClick={acts.append}>Append</button>
    </div>
  ),
  [liveList],
);

createApp(
  <div>
    <output id="logical-position" />
    <div id="fixed">
      <MorphScroll ref={fixed} direction="x" fromRight size={[300, 120]}
        objects={{ size: [80, 120], gap: 10 }} edge={{ size: 20 }}
        controls={{ wheel: true, drag: true, bar: <span style={{ display: "block", height: "12px", background: "black" }} /> }}
        onScrollPosition={(left) => { document.querySelector("#logical-position")!.textContent = String(left); }}>
        {Array.from({ length: 9 }, (_, index) => <div key={index}>{index}</div>)}
      </MorphScroll>
    </div>
    <div id="virtual">
      <MorphScroll ref={virtual} direction="x" fromRight size={[300, 120]}
        objects={{ size: [80, 120], gap: 10 }} render="virtual">
        {Array.from({ length: 100 }, (_, index) => <div key={index}>{index}</div>)}
      </MorphScroll>
    </div>
    <div id="flow">
      <MorphScroll direction="x" fromRight size={[160, 80]} objects={{ size: ["auto", "full"], gap: 10 }}>
        <div style={{ width: "80px" }}>One</div>
        <div style={{ width: "120px" }}>Two</div>
        <div style={{ width: "100px" }}>Three</div>
      </MorphScroll>
    </div>
    <div id="slider">
      <MorphScroll ref={slider} direction="x" fromRight mode="sliderMenu" size={[300, 100]}
        controls={{ arrows: true, bar: [<span>One</span>, <span>Two</span>, <span>Three</span>] }}>
        <div>One</div><div>Two</div><div>Three</div>
      </MorphScroll>
    </div>
    <div id="vertical">
      <MorphScroll fromRight size={[300, 100]} objects={{ size: [80, 50], lines: 1 }}
        controls={{ bar: <span style={{ display: "block", width: "12px", height: "100%", background: "black" }} /> }}>
        <div>One</div><div>Two</div><div>Three</div>
      </MorphScroll>
    </div>
    <div id="responsive" style={{ width: "300px", height: "100px" }}>
      <MorphScroll ref={responsive} direction="x" fromRight size="auto" objects={{ size: [80, 100], gap: 10 }}>
        {Array.from({ length: 9 }, (_, index) => <div key={index}>{index}</div>)}
      </MorphScroll>
    </div>
    <div id="measured" style={{ width: "300px", height: "100px" }}>
      <MorphScroll ref={measured} direction="x" fromRight mode="slider" size="auto"
        pages={{ basis: "object", align: "center" }} objects={{ size: ["firstChild", "firstChild"], gap: 10 }}>
        {Array.from({ length: 4 }, (_, index) => <div key={index} style={{ width: "200px", height: "100px" }}>{index}</div>)}
      </MorphScroll>
    </div>
    <div id="variable">
      <MorphScroll ref={variable} direction="x" fromRight size={[300, 100]}
        objects={{ size: ["auto", "full"], gap: 10 }} render="virtual">
        {Array.from({ length: 60 }, (_, index) => <div key={index} style={{ width: `${80 + index % 3 * 20}px` }}>{index}</div>)}
      </MorphScroll>
    </div>
    <LiveList />
    <div id="initial-pixel">
      <MorphScroll direction="x" fromRight size={[160, 80]} objects={{ size: [80, 80], gap: 10 }} initialPosition={90}>
        <div>One</div><div>Two</div><div>Three</div><div>Four</div>
      </MorphScroll>
    </div>
    <div id="initial-end">
      <MorphScroll direction="x" fromRight size={[160, 80]} objects={{ size: [80, 80], gap: 10 }} initialPosition="end">
        <div>One</div><div>Two</div><div>Three</div><div>Four</div>
      </MorphScroll>
    </div>
  </div>,
  "#app",
);
