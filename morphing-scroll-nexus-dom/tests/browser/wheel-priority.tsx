import { createApp } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

createApp(<>
  <div id="nested"><MorphScroll size={[400, 300]}>
    <article style={{ height: "900px" }}>
      <MorphScroll direction="x" size={[300, 120]} objects={{ size: [150, 120] }}>
        <div><div id="native-scroll" style={{ height: "120px", overflowY: "auto" }}>
          <div style={{ height: "300px" }}>Native child</div>
        </div></div>
        {[1, 2, 3].map((number) => <div key={number}>Card {number}</div>)}
      </MorphScroll>
    </article>
  </MorphScroll></div>
  <div id="disabled"><MorphScroll size={[200, 100]} controls={{ wheel: false }} objects={{ size: [200, 40] }}>
    {Array.from({ length: 10 }, (_, index) => <div key={index}>Disabled {index}</div>)}
  </MorphScroll></div>
  <div id="handoff"><MorphScroll size={[400, 300]}>
    <article style={{ height: "900px" }}><MorphScroll direction="x" size={[300, 100]} objects={{ size: [150, 100], lines: 1 }}>
      {Array.from({ length: 5 }, (_, index) => <div key={index}>Handoff {index}</div>)}
    </MorphScroll></article>
  </MorphScroll></div>
</>, "#app");
