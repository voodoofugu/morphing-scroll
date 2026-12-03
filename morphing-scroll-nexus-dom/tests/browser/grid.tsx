import { component, createApp, store } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "../../src/index.js";

const virtual = { current: null as MorphScrollHandle | null };
const live = { current: null as MorphScrollHandle | null };
const rows = { current: null as MorphScrollHandle | null };
const right = { current: null as MorphScrollHandle | null };
const horizontal = { current: null as MorphScrollHandle | null };
Object.assign(window, { gridVirtual: virtual, gridLive: live, gridRows: rows, gridRight: right, gridHorizontal: horizontal });
const state = store({
  state: { items: Array.from({ length: 10 }, (_, index) => ({ id: `item-${index}` })) },
  acts: ({ list }) => ({ append: () => list("items").append({ id: "item-10" }) }),
});
const Live = component(({ $, acts }) => <div id="live">
  <MorphScroll ref={live} size={[300, 180]} objects={{ size: [90, 50], gap: 10, lines: 2, order: "column" }}
    items={$.items} renderItem={(item) => <span>{item.map((value) => value.id)}</span>} />
  <button onClick={acts.append}>Append</button>
</div>, [state]);

createApp(<div>
  <div id="rows"><MorphScroll ref={rows} size={[300, 180]} objects={{ size: [90, 50], gap: 10, lines: 2, order: "row", align: "center" }}>
    {Array.from({ length: 5 }, (_, index) => <span key={index}>{index}</span>)}
  </MorphScroll></div>
  <div id="right"><MorphScroll ref={right} fromRight size={[300, 180]} objects={{ size: [90, 50], gap: 10, lines: 2, order: "row" }}>
    {Array.from({ length: 5 }, (_, index) => <span key={index}>{index}</span>)}
  </MorphScroll></div>
  <div id="virtual"><MorphScroll ref={virtual} size={[300, 180]} render="virtual" objects={{ size: [90, 50], gap: 10, lines: 2, order: "column" }}>
    {Array.from({ length: 100 }, (_, index) => <span key={index}>{index}</span>)}
  </MorphScroll></div>
  <div id="responsive" style={{ width: "300px", height: "180px" }}><MorphScroll size="auto" objects={{ size: [90, 50], gap: 10, order: "row" }}>
    {Array.from({ length: 8 }, (_, index) => <span key={index}>{index}</span>)}
  </MorphScroll></div>
  <div id="horizontal"><MorphScroll ref={horizontal} direction="x" size={[260, 130]} objects={{ size: [70, 50], gap: 10, lines: 2, order: "row" }}>
    {Array.from({ length: 8 }, (_, index) => <span key={index}>{index}</span>)}
  </MorphScroll></div>
  <Live />
</div>, "#app");
