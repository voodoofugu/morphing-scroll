import { createApp } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "../../src/index.js";

const scroll = { current: null as MorphScrollHandle | null };
Object.assign(window, { pageModelScroll: scroll });

createApp(
  <>
    <output id="metrics">0</output>
    <output id="clicks">0</output>
    <output id="navigation" />
    <div id="frame" style={{ width: "300px", height: "120px" }}>
      <MorphScroll
        ref={scroll}
        size="auto"
        direction="x"
        mode="slider"
        pages="object"
        edge={{ size: 20 }}
        trackVisibility
        controls={{ arrows: true, drag: true, bar: { element: [<span>One</span>, <span>Two</span>, <span>Three</span>], edgeGap: -40 } }}
        objects={{ size: ["firstChild", "firstChild"], gap: 10 }}
        onScrollPosition={(_left, _top, max) => {
          const output = document.querySelector("#metrics");
          if (output) output.textContent = String(max.x);
        }}
        onNavigate={(event) => {
          const output = document.querySelector("#navigation");
          if (output) output.textContent += `${event.reason}:${event.axis}:${event.from}->${event.to};`;
        }}
      >
        {[1, 2, 3].map((number) => (
          <div key={number} style={{ width: number === 2 ? "160px" : "200px", height: number === 2 ? "70px" : "100px" }}>
            Object {number}
            {number === 1 && <button onClick={() => {
              const output = document.querySelector("#clicks");
              if (output) output.textContent = String(Number(output.textContent) + 1);
            }}>Open object</button>}
          </div>
        ))}
      </MorphScroll>
    </div>
    <div id="vertical-frame" style={{ width: "120px", height: "160px" }}>
      <MorphScroll
        size="auto"
        direction="y"
        mode="slider"
        pages={{ basis: "object", align: "center" }}
        controls={{ arrows: true }}
        objects={{ size: ["firstChild", "firstChild"], gap: 10 }}
      >
        {[1, 2, 3].map((number) => (
          <div key={number} style={{ width: "100px", height: "80px" }}>Object {number}</div>
        ))}
      </MorphScroll>
    </div>
  </>,
  "#app",
);
