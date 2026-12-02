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
  </div>,
  "#app",
);
