import { component, createApp, store } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

const list = store({
  state: { items: Array.from({ length: 4 }, (_, index) => ({ id: index, text: `Item ${index}` })) },
  acts: ({ list }) => ({
    append: () => list("items").append({ id: Date.now(), text: "Appended" }),
  }),
});

const LiveEnd = component(
  ({ $, acts }) => (
    <div>
      <MorphScroll size={[200, 80]} objects={{ size: [200, 40] }} initialPosition="end" stickToEnd
        items={$.items} renderItem={(item) => <span>{item.map((value) => value.text)}</span>} />
      <MorphScroll size={[200, 80]} objects={{ size: [200, 40] }} initialPosition="end"
        items={$.items} renderItem={(item) => <span>{item.map((value) => value.text)}</span>} />
      <button id="append" onClick={acts.append}>Append</button>
    </div>
  ),
  [list],
);

const delayed = store({
  state: { items: [] as { id: number }[] },
  acts: ({ get, list }) => ({
    append: () => list("items").append({ id: get("items").length }),
  }),
});

const DelayedEnd = component(
  ({ $, acts }) => (
    <div>
      <MorphScroll size={[200, 80]} objects={{ size: [200, 40] }} initialPosition="end"
        items={$.items} renderItem={(item) => <span>{item.map((value) => value.id)}</span>} />
      <button id="append-delayed" onClick={acts.append}>Append delayed</button>
    </div>
  ),
  [delayed],
);

createApp(
  <div>
    <MorphScroll size={[200, 80]} objects={{ size: [200, 40] }} initialPosition="end">
      <div>One</div><div>Two</div><div>Three</div><div>Four</div>
    </MorphScroll>
    <MorphScroll direction="x" size={[80, 40]} objects={{ size: [40, 40] }} initialPosition="end">
      <div>One</div><div>Two</div><div>Three</div><div>Four</div>
    </MorphScroll>
    <MorphScroll direction="x" mode="slider" size={[80, 40]} initialPosition="end">
      <div>One</div><div>Two</div><div>Three</div>
    </MorphScroll>
    <MorphScroll size={[200, 80]} objects={{ size: ["full", "auto"] }} stickToEnd>
      <div id="growing-row" style={{ height: "60px" }}>One</div>
      <div style={{ height: "60px" }}>Two</div>
      <div style={{ height: "60px" }}>Three</div>
    </MorphScroll>
    <LiveEnd />
    <DelayedEnd />
  </div>,
  "#app",
);
