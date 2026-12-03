import { createApp } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "../../src/index.js";

const handle = { current: null as MorphScrollHandle | null };
const rendered: string[][] = [];
const app = createApp(
  <MorphScroll ref={handle} size={[200, 100]} objects={{ size: [200, 40], gap: 10 }} render="virtual"
    onRenderedKeysChange={(keys) => rendered.push(keys)}>
    {Array.from({ length: 100 }, (_, index) => <div key={`row-${index + 1}`}>Row {index + 1}</div>)}
  </MorphScroll>,
  "#app",
);

Object.assign(window, { scrollHandle: handle, renderedKeys: rendered, disposeScroll: () => app.dispose() });
