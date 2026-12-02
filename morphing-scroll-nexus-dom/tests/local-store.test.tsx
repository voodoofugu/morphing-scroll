import { expect, it, vi } from "vitest";
import { component, createApp, onCleanup, store } from "nexus-dom";

it("isolates locally declared stores while retaining store resources for the app", () => {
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
  expect(storeCleanup).not.toHaveBeenCalled();

  app.dispose();
  expect(ownerCleanup).toHaveBeenCalledTimes(2);
  expect(storeCleanup).toHaveBeenCalledTimes(2);
});
