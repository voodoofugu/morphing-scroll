import { createApp } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

createApp(
  <div>
    <MorphScroll size={[200, 100]} objects={{ size: [200, 40], gap: 10 }}>
      <div>One</div>
      <div>Two</div>
      <div>Three</div>
      <div>Four</div>
    </MorphScroll>
    <MorphScroll direction="x" size={[100, 50]} objects={{ size: [80, 50] }}>
      <div>Left</div>
      <div>Middle</div>
      <div>Right</div>
    </MorphScroll>
    <MorphScroll size={[200, 100]} objects={{ size: [200, 40], gap: 10 }} render="virtual">
      {Array.from({ length: 1_000 }, (_, index) => <div key={index}>Item {index}</div>)}
    </MorphScroll>
  </div>,
  "#app",
);
