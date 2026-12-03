import { createApp } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

createApp(<>
  <div id="scroll"><MorphScroll size={[200, 100]} controls={{ bar: true }} objects={{ size: [200, 40] }}>
    {Array.from({ length: 10 }, (_, index) => <div key={index}>Row {index}</div>)}
  </MorphScroll></div>
  <div id="slider"><MorphScroll direction="x" mode="slider" size={[200, 100]}
    controls={{ bar: true, arrows: <b>→</b> }} objects={{ size: ["full", "full"] }}>
    {[1, 2, 3].map((number) => <div key={number}>Page {number}</div>)}
  </MorphScroll></div>
</>, "#app");
