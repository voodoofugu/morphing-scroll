import { component, createApp, store } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

const model = store({ state: { rows: Array.from({ length: 60 }, (_, index) => ({ id: `row-${index}` })) } });
const View = component(({ $ }) => <>
  <div id="virtual"><MorphScroll size={[200, 100]} objects={{ size: [200, 40], gap: 10 }}
    render={{ mode: "virtual", deferLoadOnScroll: true }} fallback={{ loading: <span>Loading</span> }}>
    {Array.from({ length: 60 }, (_, index) => <span key={index}>Static {index}</span>)}
  </MorphScroll></div>
  <div id="lazy"><MorphScroll size={[200, 100]} objects={{ size: [200, 40], gap: 10 }}
    render={{ mode: "lazy", deferLoadOnScroll: true }}>
    {Array.from({ length: 60 }, (_, index) => <span key={index}>Lazy {index}</span>)}
  </MorphScroll></div>
  <div id="live"><MorphScroll size={[200, 100]} objects={{ size: [200, 40], gap: 10 }}
    render={{ mode: "virtual", deferLoadOnScroll: true }} fallback={<span>Pending</span>}
    items={$.rows} renderItem={(item) => <span>{item.map((row) => row.id)}</span>} />
  </div>
  <div id="measured"><MorphScroll size={[200, 100]} objects={{ size: ["full", "auto"], gap: 10 }}
    render={{ mode: "virtual", deferLoadOnScroll: true }} fallback={{ loading: <span>Measuring</span> }}>
    {Array.from({ length: 60 }, (_, index) => <div key={index} style={{ height: "40px" }}>Measured {index}</div>)}
  </MorphScroll></div>
</>, [model]);

createApp(<View />, "#app");
