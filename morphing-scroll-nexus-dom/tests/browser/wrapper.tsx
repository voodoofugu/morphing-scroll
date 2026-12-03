import { createApp } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "../../src/index.js";

const fixed = { current: null as MorphScrollHandle | null };
const virtual = { current: null as MorphScrollHandle | null };
const objectPage = { current: null as MorphScrollHandle | null };
const rightPage = { current: null as MorphScrollHandle | null };
const viewportPage = { current: null as MorphScrollHandle | null };
Object.assign(window, { wrapperFixed: fixed, wrapperVirtual: virtual, wrapperPage: objectPage, wrapperRightPage: rightPage, wrapperViewportPage: viewportPage });

createApp(
  <div>
    <div id="fixed">
      <MorphScroll ref={fixed} size={[200, 100]} objects={{ size: ["full", 30], gap: 10 }}
        wrapper={{ margin: [10, 20, 30, 40] }}>
        <div>One</div><div>Two</div><div>Three</div>
      </MorphScroll>
    </div>
    <div id="minimum">
      <MorphScroll size={[200, 100]} objects={{ size: ["full", 20] }}
        wrapper={{ margin: 10, minSize: "full" }}><div>One</div></MorphScroll>
    </div>
    <div id="center">
      <MorphScroll size={[200, 200]} objects={{ size: [100, 50] }}
        wrapper={{ align: "center" }}><div>One</div></MorphScroll>
    </div>
    <div id="long">
      <MorphScroll size={[200, 100]} objects={{ size: [100, 40], lines: 1 }}
        wrapper={{ align: "center" }}>
        <div>One</div><div>Two</div><div>Three</div><div>Four</div><div>Five</div>
      </MorphScroll>
    </div>
    <div id="paired">
      <MorphScroll direction="x" size={[300, 200]} objects={{ size: [100, 50] }}
        wrapper={{ minSize: [100, 50], align: ["end", "center"] }}><div>One</div></MorphScroll>
    </div>
    <div id="virtual">
      <MorphScroll ref={virtual} size={[200, 100]} objects={{ size: [200, 40], gap: 10 }}
        wrapper={{ margin: [20, 0, 20, 0] }} render="virtual">
        {Array.from({ length: 100 }, (_, index) => <div key={index}>{index}</div>)}
      </MorphScroll>
    </div>
    <div id="object-page">
      <MorphScroll ref={objectPage} direction="x" mode="slider" size={[300, 100]}
        objects={{ size: ["firstChild", "firstChild"], gap: 10 }}
        pages={{ basis: "object", align: "center" }} wrapper={{ margin: [0, 30, 0, 40] }}>
        <div style={{ width: "200px", height: "100px" }}>One</div>
        <div style={{ width: "200px", height: "100px" }}>Two</div>
        <div style={{ width: "200px", height: "100px" }}>Three</div>
      </MorphScroll>
    </div>
    <div id="right-page">
      <MorphScroll ref={rightPage} direction="x" fromRight mode="slider" size={[300, 100]}
        objects={{ size: ["firstChild", "firstChild"], gap: 10 }}
        pages={{ basis: "object", align: "center" }} wrapper={{ margin: [0, 30, 0, 40] }}>
        <div style={{ width: "200px", height: "100px" }}>One</div>
        <div style={{ width: "200px", height: "100px" }}>Two</div>
        <div style={{ width: "200px", height: "100px" }}>Three</div>
      </MorphScroll>
    </div>
    <div id="viewport-page">
      <MorphScroll ref={viewportPage} direction="x" mode="slider" size={[300, 100]}
        wrapper={{ margin: [0, 20, 0, 20] }}>
        <div>One</div><div>Two</div><div>Three</div>
      </MorphScroll>
    </div>
  </div>,
  "#app",
);
