import { component, createApp, store } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "../../src/index.js";

const model = store({
  state: { rows: [
    { id: "empty-a", shown: false },
    { id: "a", shown: true },
    { id: "empty-b", shown: false },
    { id: "b", shown: true },
    { id: "c", shown: true },
    { id: "d", shown: true },
  ] },
  acts: ({ list }) => ({
    moveLastFirst: () => list("rows").move(5, 0),
    append: () => list("rows").append({ id: "e", shown: true }),
    removeFirst: () => list("rows").remove(0),
  }),
});
const handle = { current: null as MorphScrollHandle | null };
const rendered: string[][] = [];
const View = component(({ $, acts }) => <>
  <button id="move" onClick={acts.moveLastFirst}>Move</button>
  <button id="append" onClick={acts.append}>Append</button>
  <button id="remove" onClick={acts.removeFirst}>Remove</button>
  <MorphScroll ref={handle} size={[200, 100]} objects={{ size: [200, 40], gap: 10, empty: "clear" }}
    render="virtual" items={$.rows}
    renderItem={(item) => item.branch((value) => value.shown ? <article>{value.id}</article> : null)}
    onRenderedKeysChange={(keys) => rendered.push(keys)} />
</>, [model]);

createApp(<View />, "#app");
Object.assign(window, { liveClearHandle: handle, liveClearRendered: rendered });
