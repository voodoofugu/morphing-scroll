import { component, createApp } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "../../src/index.js";

let mounts = 0;
const Empty = component(() => { mounts++; return null; });
const handle = { current: null as MorphScrollHandle | null };
const keys: string[][] = [];
const plain = new URLSearchParams(location.search).has("plain");
const children = [
  <Empty key="empty-0" />,
  <div key="box-0">Box 0</div>,
  <Empty key="empty-1" />,
  ...Array.from({ length: 7 }, (_, index) => <div key={`box-${index + 1}`}>Box {index + 1}</div>),
  <Empty key="empty-2" />,
];

createApp(<MorphScroll ref={handle} size={[200, 100]} objects={{ size: [200, 40], gap: 10, empty: "clear" }}
  render={plain ? undefined : "virtual"} onRenderedKeysChange={(value) => keys.push(value)}>{children}</MorphScroll>, "#app");

Object.assign(window, { clearHandle: handle, clearKeys: keys, getClearMounts: () => mounts });
