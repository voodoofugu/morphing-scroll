import { expect, it, vi } from "vitest";
import { createApp } from "nexus-dom";
import { ResizeTracker } from "../src/index.js";

it("observes resize and disconnects when its root is removed", () => {
  const observe = vi.fn();
  const disconnect = vi.fn();
  let notify: ResizeObserverCallback | undefined;
  const OriginalResizeObserver = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    constructor(callback: ResizeObserverCallback) {
      notify = callback;
    }
    observe = observe;
    unobserve = vi.fn();
    disconnect = disconnect;
  };

  try {
    const app = createApp();
    const host = document.createElement("div");
    const onResize = vi.fn();
    const root = app.render(
      <ResizeTracker measure="all" onResize={onResize}>
        <span>Content</span>
      </ResizeTracker>,
      host,
    );
    const wrapper = host.querySelector("[resize-tracker]");
    expect(wrapper).not.toBeNull();
    expect(observe).toHaveBeenCalledWith(wrapper);
    expect(host.textContent).toBe("Content");

    const rect = { width: 120, height: 40 } as DOMRectReadOnly;
    notify?.([{ contentRect: rect } as ResizeObserverEntry], {} as ResizeObserver);
    expect(onResize).toHaveBeenCalledWith(rect);

    root.dispose();
    expect(disconnect).toHaveBeenCalled();
    app.dispose();
  } finally {
    globalThis.ResizeObserver = OriginalResizeObserver;
  }
});
