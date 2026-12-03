import { component, createApp, store } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "../../src/index.js";

const grid = { current: null as MorphScrollHandle | null };
const column = { current: null as MorphScrollHandle | null };
const columnOrder = { current: null as MorphScrollHandle | null };
const virtual = { current: null as MorphScrollHandle | null };
const right = { current: null as MorphScrollHandle | null };
const tracking = { current: null as MorphScrollHandle | null };
const wrapped = { current: null as MorphScrollHandle | null };
const wrappedRight = { current: null as MorphScrollHandle | null };
const positions: [number, number][] = [];
const hybridRender = new URLSearchParams(location.search).has("lazy") ? "lazy" : "virtual";
const liveModel = store({
  state: { rows: Array.from({ length: 12 }, (_, index) => ({ id: `live-${index + 1}` })) },
  acts: ({ list }) => ({
    swapVisible: () => list("rows").move(4, 5),
    append: () => list("rows").append({ id: "live-13" }),
  }),
});
const live = { current: null as MorphScrollHandle | null };
const LiveGrid = component(({ $, acts }) => <>
  <button id="swap-live" onClick={acts.swapVisible}>Swap</button>
  <button id="append-live" onClick={acts.append}>Append</button>
  <div id="live"><MorphScroll ref={live} direction="hybrid" size={[180, 120]}
    objects={{ size: [80, 60], gap: 10, lines: 3 }} render="virtual"
    items={$.rows} renderItem={(item) => <div>{item.map((value) => value.id)}</div>} />
  </div>
</>, [liveModel]);
const Empty = component(() => null);
const emptyLiveModel = store({ state: { rows: [
  { id: "blank", shown: false },
  ...Array.from({ length: 4 }, (_, index) => ({ id: `survivor-${index + 1}`, shown: true })),
] } });
const EmptyLive = component(({ $ }) => <div id="empty-live"><MorphScroll direction="hybrid" size={[180, 120]}
  objects={{ size: [80, 60], gap: 10, lines: 2, empty: "clear" }} render="virtual"
  items={$.rows} renderItem={(item) => item.branch((value) => value.shown ? <div>{value.id}</div> : null)} />
</div>, [emptyLiveModel]);
let endIndex = 6;
const endModel = store({ state: { rows: Array.from({ length: 6 }, (_, index) => ({ id: `end-${index + 1}` })) },
  acts: ({ list }) => ({ append: () => list("rows").append({ id: `end-${++endIndex}` }) }) });
const EndGrid = component(({ $, acts }) => <>
  <button id="append-end" onClick={acts.append}>Append end</button>
  <div id="end-grid"><MorphScroll direction="hybrid" size={[180, 120]} initialPosition={["end", "end"]}
    stickToEnd={[false, true]} objects={{ size: [80, 60], gap: 10, lines: 3 }} render="virtual"
    items={$.rows} renderItem={(item) => <div>{item.map((value) => value.id)}</div>} />
  </div>
</>, [endModel]);
createApp(<>
  <div id="grid"><MorphScroll ref={grid} direction="hybrid" size={[180, 120]}
    objects={{ size: [80, 60], gap: 10, lines: 3 }} controls={{ drag: true, keys: { mode: "focus" } }}
    onScrollPosition={(x, y) => positions.push([x, y])}>
    {Array.from({ length: 12 }, (_, index) => <div key={`cell-${index + 1}`}>Cell {index + 1}</div>)}
  </MorphScroll></div>
  <div id="column"><MorphScroll ref={column} direction="hybrid" size={[180, 120]}
    objects={{ size: [240, 60], gap: 10 }}>
    {Array.from({ length: 4 }, (_, index) => <div key={`column-${index + 1}`}>Column {index + 1}</div>)}
  </MorphScroll></div>
  <div id="column-order"><MorphScroll ref={columnOrder} direction="hybrid" size={[180, 120]}
    objects={{ size: [80, 60], gap: 10, lines: 2, order: "column" }}>
    {Array.from({ length: 6 }, (_, index) => <div key={`ordered-${index + 1}`}>Ordered {index + 1}</div>)}
  </MorphScroll></div>
  <div id="virtual"><MorphScroll ref={virtual} direction="hybrid" size={[180, 120]}
    objects={{ size: [80, 60], gap: 10, lines: 3 }} render={hybridRender}>
    {Array.from({ length: 12 }, (_, index) => <div key={`virtual-${index + 1}`}>Virtual {index + 1}</div>)}
  </MorphScroll></div>
  <div id="right"><MorphScroll ref={right} direction="hybrid" fromRight size={[180, 120]}
    objects={{ size: [80, 60], gap: 10, lines: 3 }} render="virtual" edge>
    {Array.from({ length: 12 }, (_, index) => <div key={`right-${index + 1}`}>Right {index + 1}</div>)}
  </MorphScroll></div>
  <LiveGrid />
  <div id="empty-grid"><MorphScroll direction="hybrid" size={[180, 120]}
    objects={{ size: [80, 60], gap: 10, lines: 2, empty: "clear" }} render="virtual">
    <Empty key="empty" />
    {Array.from({ length: 4 }, (_, index) => <div key={`survivor-${index + 1}`}>Survivor {index + 1}</div>)}
  </MorphScroll></div>
  <EmptyLive />
  <EndGrid />
  <div id="wheel-grid"><MorphScroll direction="hybrid" size={[180, 120]}
    controls={{ wheel: { changeDirection: true } }}
    objects={{ size: [80, 60], gap: 10, lines: 3 }}>
    {Array.from({ length: 12 }, (_, index) => <div key={`wheel-${index + 1}`}>Wheel {index + 1}</div>)}
  </MorphScroll></div>
  <div id="wheel-fallback"><MorphScroll direction="hybrid" size={[180, 120]}
    controls={{ wheel: { changeDirection: true } }}
    objects={{ size: [80, 60], gap: 10, lines: 1 }}>
    {Array.from({ length: 12 }, (_, index) => <div key={`wheel-fallback-${index + 1}`}>Wheel fallback {index + 1}</div>)}
  </MorphScroll></div>
  <div id="wheel-combo"><MorphScroll direction="hybrid" size={[180, 120]}
    controls={{ wheel: { changeDirection: true, changeDirectionBtn: "ShiftLeft+KeyX" } }}
    objects={{ size: [80, 60], gap: 10, lines: 3 }}>
    {Array.from({ length: 12 }, (_, index) => <div key={`combo-${index + 1}`}>Combo {index + 1}</div>)}
  </MorphScroll></div>
  <div id="tracking"><MorphScroll ref={tracking} direction="hybrid" size={[180, 120]} trackVisibility edge={{ element: <span>Fade</span>, size: 20 }}
    objects={{ size: [80, 60], gap: 10, lines: 3 }}>
    {Array.from({ length: 12 }, (_, index) => <div key={`tracking-${index + 1}`}>Tracking {index + 1}</div>)}
  </MorphScroll></div>
  <div id="wrapped"><MorphScroll ref={wrapped} direction="hybrid" size={[180, 120]}
    wrapper={{ margin: [10, 20, 30, 40], minSize: [300, 280] }}
    objects={{ size: [80, 60], gap: 10, lines: 3 }} render="virtual">
    {Array.from({ length: 12 }, (_, index) => <div key={`wrap-${index + 1}`}>Wrap {index + 1}</div>)}
  </MorphScroll></div>
  <div id="wrapped-right"><MorphScroll ref={wrappedRight} direction="hybrid" fromRight size={[180, 120]}
    wrapper={{ margin: [10, 20, 30, 40], minSize: [300, 280] }}
    objects={{ size: [80, 60], gap: 10, lines: 3 }} render="virtual">
    {Array.from({ length: 12 }, (_, index) => <div key={`wrapright-${index + 1}`}>Wrap right {index + 1}</div>)}
  </MorphScroll></div>
  <div id="wrapper-center"><MorphScroll direction="hybrid" size={[180, 120]}
    wrapper={{ align: ["center", "center"] }} objects={{ size: [80, 60], lines: 1 }}>
    <div>Centered</div>
  </MorphScroll></div>
  <div id="native-bars"><MorphScroll direction="hybrid" size={[180, 120]}
    controls={{ bar: true }} objects={{ size: [80, 60], gap: 10, lines: 3 }}>
    {Array.from({ length: 12 }, (_, index) => <div key={`native-${index + 1}`}>Native {index + 1}</div>)}
  </MorphScroll></div>
</>, "#app");
Object.assign(window, { hybridGrid: grid, hybridColumn: column, hybridColumnOrder: columnOrder, hybridVirtual: virtual, hybridRight: right, hybridLive: live, hybridTracking: tracking, hybridWrapped: wrapped, hybridWrappedRight: wrappedRight, hybridPositions: positions });
