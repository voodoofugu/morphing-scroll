import { component, createApp, store } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

const model = store({
  state: { shown: false, rows: [{ id: "live", shown: false }] },
  acts: ({ get, set, list }) => ({
    toggleStatic: () => set({ shown: !get("shown") }),
    toggleLive: () => list("rows").replace(0, { id: "live", shown: !get("rows")[0]!.shown }),
  }),
});

const EmptyStatic = component(({ $ }) => $.shown.branch((shown) => shown ? <strong>Static ready</strong> : null), [model]);
const View = component(({ $, acts }) => <>
  <button id="toggle-static" onClick={acts.toggleStatic}>Toggle static</button>
  <button id="toggle-live" onClick={acts.toggleLive}>Toggle live</button>
  <div id="static"><MorphScroll size={[200, 100]} objects={{ size: [200, 40], gap: 10, empty: "fallback" }} render="virtual"
    fallback={{ loading: <span>Loading</span>, empty: <em>Empty static</em> }}>
    <EmptyStatic key="empty" />
    <span key="filled">Filled</span>
  </MorphScroll></div>
  <div id="live"><MorphScroll size={[200, 100]} objects={{ size: [200, 40], empty: "fallback" }}
    fallback={<em>Empty live</em>} items={$.rows}
    renderItem={(item) => item.branch((value) => value.shown ? <strong>Live ready</strong> : null)} />
  </div>
</>, [model]);

createApp(<View />, "#app");
