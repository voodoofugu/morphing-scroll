import { createApp } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

const art = <span className="edge-art">Fade</span>;
createApp(<div>
  <div id="vertical"><MorphScroll size={[200, 100]} objects={{ size: [200, 50] }} edge={{ element: art, size: 20 }}>
    {Array.from({ length: 5 }, (_, index) => <div key={index}>{index}</div>)}
  </MorphScroll></div>
  <div id="horizontal"><MorphScroll direction="x" fromRight size={[200, 100]} objects={{ size: [100, 100], lines: 1 }} edge={{ element: art, size: 24 }}>
    {Array.from({ length: 5 }, (_, index) => <div key={index}>{index}</div>)}
  </MorphScroll></div>
  <div id="bare"><MorphScroll size={[200, 100]} objects={{ size: [200, 50] }} edge>
    {Array.from({ length: 5 }, (_, index) => <div key={index}>{index}</div>)}
  </MorphScroll></div>
  <div id="node"><MorphScroll size={[200, 100]} objects={{ size: [200, 50] }} edge={<span>Own edge</span>}>
    {Array.from({ length: 5 }, (_, index) => <div key={index}>{index}</div>)}
  </MorphScroll></div>
</div>, "#app");
