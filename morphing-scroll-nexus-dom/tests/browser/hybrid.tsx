import { createApp } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "../../src/index.js";

const grid = { current: null as MorphScrollHandle | null };
const column = { current: null as MorphScrollHandle | null };
const columnOrder = { current: null as MorphScrollHandle | null };
const virtual = { current: null as MorphScrollHandle | null };
const right = { current: null as MorphScrollHandle | null };
const positions: [number, number][] = [];
const hybridRender = new URLSearchParams(location.search).has("lazy") ? "lazy" : "virtual";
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
    objects={{ size: [80, 60], gap: 10, lines: 3 }} render="virtual">
    {Array.from({ length: 12 }, (_, index) => <div key={`right-${index + 1}`}>Right {index + 1}</div>)}
  </MorphScroll></div>
</>, "#app");
Object.assign(window, { hybridGrid: grid, hybridColumn: column, hybridColumnOrder: columnOrder, hybridVirtual: virtual, hybridRight: right, hybridPositions: positions });
