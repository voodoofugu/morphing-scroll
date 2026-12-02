import { createApp } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

createApp(
  <MorphScroll size={[400, 300]}>
    <article style={{ height: "900px" }}>
      <h1>Page with a nested rail</h1>
      <MorphScroll direction="x" size={[300, 120]} controls={{ wheel: true }} objects={{ size: [150, 120] }}>
        {[1, 2, 3, 4].map((number) => <div key={number}>Card {number}</div>)}
      </MorphScroll>
    </article>
  </MorphScroll>,
  "#app",
);
