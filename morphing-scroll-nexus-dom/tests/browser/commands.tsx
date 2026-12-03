import { createApp } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "../../src/index.js";

const handle = { current: null as MorphScrollHandle | null };
const rendered: string[][] = [];
const navigation: string[] = [];
const app = createApp(
  <MorphScroll ref={handle} size={[200, 100]} objects={{ size: [200, 40], gap: 10 }} render="virtual"
    onRenderedKeysChange={(keys) => rendered.push(keys)}
    onNavigate={(event) => navigation.push(`${event.reason}:${event.axis}:${event.from}->${event.to}`)}>
    {Array.from({ length: 100 }, (_, index) => <div key={`row-${index + 1}`}>Row {index + 1}</div>)}
  </MorphScroll>,
  "#app",
);

Object.assign(window, { scrollHandle: handle, renderedKeys: rendered, navigation, disposeScroll: () => app.dispose() });
