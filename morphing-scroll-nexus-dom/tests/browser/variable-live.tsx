import { component, createApp, store } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

const model = store({
  state: { items: [
    { id: "a", height: 40 },
    { id: "b", height: 120 },
    { id: "c", height: 60 },
    { id: "d", height: 90 },
  ] },
  acts: ({ get, list }) => ({
    moveThirdFirst: () => list("items").move(2, 0),
    growFirst: () => list("items").replace(0, { ...get("items")[0]!, height: 100 }),
  }),
});
const renderMode = new URLSearchParams(location.search).has("virtual") ? "virtual" : "lazy";

const View = component(({ $, acts }) => (
  <>
    <button id="move-third" onClick={acts.moveThirdFirst}>Move third first</button>
    <button id="grow-first" onClick={acts.growFirst}>Grow first</button>
    <MorphScroll size={[200, 100]} objects={{ size: ["full", "auto"], gap: 10 }} render={renderMode}
      items={$.items} renderItem={(item) => (
        <article style={item.map((value) => ({ height: `${value.height}px` }))}>
          {item.map((value) => value.id)}
        </article>
      )} />
  </>
), [model]);

createApp(<View />, "#app");
