import { expect, it, vi } from "vitest";
import { component, createApp, onCleanup, store } from "nexus-dom";

it("isolates locally declared stores and releases each one with its root", () => {
  const ownerCleanup = vi.fn();
  const storeCleanup = vi.fn();

  function Counter({ label }: { label: string }) {
    const local = store({
      state: { count: 0 },
      mount: () => storeCleanup,
    });
    const View = component(
      ({ $, state }) => (
        <button onClick={() => $.count.set((count) => count + 1)}>
          {label}: {state.count}
        </button>
      ),
      [local],
    );
    onCleanup(ownerCleanup);
    return <View />;
  }

  const app = createApp();
  const firstHost = document.createElement("div");
  const secondHost = document.createElement("div");
  const first = app.render(<Counter label="first" />, firstHost, {
    schedule: "manual",
  });
  const second = app.render(<Counter label="second" />, secondHost, {
    schedule: "manual",
  });

  firstHost.querySelector("button")?.click();
  first.flush();
  second.flush();

  expect(firstHost.textContent).toBe("first: 1");
  expect(secondHost.textContent).toBe("second: 0");

  first.dispose();
  expect(ownerCleanup).toHaveBeenCalledTimes(1);
  expect(storeCleanup).toHaveBeenCalledTimes(1);

  app.dispose();
  expect(ownerCleanup).toHaveBeenCalledTimes(2);
  expect(storeCleanup).toHaveBeenCalledTimes(2);
});

it("preserves local state across a parent update and releases it on removal", () => {
  const release = vi.fn();
  const parentStore = store({ state: { label: "before", visible: true } });

  function LocalCounter() {
    const local = store({ state: { count: 0 }, mount: () => release });
    const View = component(
      ({ $, state }) => (
        <button onClick={() => $.count.set((count) => count + 1)}>
          {state.count}
        </button>
      ),
      [local],
    );
    return <View />;
  }

  const Parent = component(
    ({ $, state }) => (
      <section>
        <span>{state.label}</span>
        {state.visible && <LocalCounter />}
        <button onClick={() => $.label.set("after")}>Update parent</button>
        <button onClick={() => $.visible.set((visible) => !visible)}>Toggle</button>
      </section>
    ),
    [parentStore],
  );
  const host = document.createElement("div");
  const app = createApp();
  const root = app.render(<Parent />, host, { schedule: "manual" });

  host.querySelector("button")?.click();
  root.flush();
  expect(host.querySelector("button")?.textContent).toBe("1");

  host.querySelectorAll("button")[1]?.click();
  root.flush();
  expect(host.querySelector("span")?.textContent).toBe("after");
  expect(host.querySelector("button")?.textContent).toBe("1");
  expect(release).not.toHaveBeenCalled();

  host.querySelectorAll("button")[2]?.click();
  root.flush();
  expect(host.querySelectorAll("button")).toHaveLength(2);
  expect(release).toHaveBeenCalledOnce();

  host.querySelectorAll("button")[1]?.click();
  root.flush();
  expect(host.querySelector("button")?.textContent).toBe("0");

  app.dispose();
  expect(release).toHaveBeenCalledTimes(2);
});
