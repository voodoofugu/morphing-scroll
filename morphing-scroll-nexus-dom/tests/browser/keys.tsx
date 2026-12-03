import { createApp } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

const cells = Array.from({ length: 10 }, (_, index) => <div key={index}>{index}</div>);
createApp(<div>
  <div id="default"><MorphScroll size={[180, 100]} objects={{ size: [180, 50] }}>{cells}</MorphScroll></div>
  <div id="pan"><MorphScroll size={[180, 100]} objects={{ size: [180, 50] }} controls={{ keys: { mode: "pan", step: 65 } }}>
    <input aria-label="Editor" />{cells}
  </MorphScroll></div>
  <div id="disabled"><MorphScroll size={[180, 100]} objects={{ size: [180, 50] }} controls={{ drag: true }}>{cells}</MorphScroll></div>
  <div id="step"><MorphScroll size={[180, 100]} objects={{ size: [180, 50] }} controls={{ keys: { mode: "step" } }}>{cells}</MorphScroll></div>
  <div id="focus"><MorphScroll size={[220, 100]} objects={{ size: [100, 50], lines: 2 }} controls={{ keys: { mode: "focus" } }}>
    {Array.from({ length: 10 }, (_, index) => <div key={index}>{index}</div>)}
  </MorphScroll></div>
  <div id="slider"><MorphScroll mode="slider" size={[180, 100]} controls={{ keys: true }}>
    <div>One</div><div>Two</div><div>Three</div>
  </MorphScroll></div>
</div>, "#app");
