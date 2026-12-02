import { createApp } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

const renderMode = new URLSearchParams(location.search).has("lazy") ? "lazy" : "virtual";

createApp(
  <MorphScroll size={[200, 100]} objects={{ size: ["full", "auto"], gap: 10 }} render={renderMode}>
    {[40, 120, 60, 90].map((height, index) => (
      <article key={index} style={{ height: `${height}px` }}>Object {index + 1}</article>
    ))}
  </MorphScroll>,
  "#app",
);
