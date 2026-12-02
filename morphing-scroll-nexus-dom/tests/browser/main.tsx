import { component, createApp, store } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

const list = store({
  state: {
    items: Array.from({ length: 100 }, (_, index) => ({
      id: index + 1,
      title: `Item ${index + 1}`,
    })),
  },
  acts: ({ list }) => ({
    moveSecondToEnd: () => list("items").move(1, 99),
  }),
});

const LiveList = component(
  ({ $, acts }) => (
    <div>
      <MorphScroll
        size={[200, 100]}
        objects={{ size: [200, 40], gap: 10 }}
        items={$.items}
        renderItem={(item) => <span>{item.map((value) => value.title)}</span>}
        render="virtual"
      />
      <button id="move-live" onClick={acts.moveSecondToEnd}>Move second to end</button>
    </div>
  ),
  [list],
);

createApp(
  <div>
    <output id="scrolling-events" />
    <MorphScroll size={[200, 100]} objects={{ size: [200, 40], gap: 10 }} onScrollingChange={(moving) => {
      const output = document.querySelector("#scrolling-events");
      if (output) output.textContent += moving ? "moving," : "idle,";
    }}>
      <div>One</div>
      <div>Two</div>
      <div>Three</div>
      <div>Four</div>
    </MorphScroll>
    <MorphScroll direction="x" size={[100, 50]} objects={{ size: [80, 50] }}>
      <div>Left</div>
      <div>Middle</div>
      <div>Right</div>
    </MorphScroll>
    <MorphScroll size={[200, 100]} objects={{ size: [200, 40], gap: 10 }} render="virtual">
      {Array.from({ length: 1_000 }, (_, index) => <div key={index}>Item {index}</div>)}
    </MorphScroll>
    <LiveList />
  </div>,
  "#app",
);
