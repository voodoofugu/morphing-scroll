import { component, createApp, store } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "../../src/index.js";

const Empty = component(() => null);
const plain = new URLSearchParams(location.search).has("plain");
const model = store({ state: { rows: [
  { id: "blank", height: 0 },
  { id: "a", height: 40 },
  { id: "b", height: 80 },
  { id: "c", height: 60 },
] } });
const staticHandle = { current: null as MorphScrollHandle | null };
const liveHandle = { current: null as MorphScrollHandle | null };
const View = component(({ $ }) => <>
  <div id="static"><MorphScroll ref={staticHandle} size={[200, 100]}
    objects={{ size: ["full", "auto"], gap: 10, empty: "clear" }} render={plain ? undefined : "virtual"}>
    <Empty key="blank" />
    <article key="a" style={{ height: "40px" }}>a</article>
    <article key="b" style={{ height: "80px" }}>b</article>
    <article key="c" style={{ height: "60px" }}>c</article>
  </MorphScroll></div>
  <div id="live"><MorphScroll ref={liveHandle} size={[200, 100]}
    objects={{ size: ["full", "auto"], gap: 10, empty: "clear" }} render={plain ? undefined : "virtual"}
    items={$.rows} renderItem={(item) => item.branch((value) => value.height
      ? <article style={{ height: `${value.height}px` }}>{value.id}</article> : null)} />
  </div>
</>, [model]);

createApp(<View />, "#app");
Object.assign(window, { measuredClearStatic: staticHandle, measuredClearLive: liveHandle });
