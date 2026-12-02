import { expect, it, vi } from "vitest";
import { createApp } from "nexus-dom";
import { IntersectionTracker } from "../src/index.js";

it("formats root margin, reports intersection, and disconnects on removal", () => {
  const observe = vi.fn();
  const disconnect = vi.fn();
  let notify: IntersectionObserverCallback | undefined;
  let options: IntersectionObserverInit | undefined;
  const OriginalIntersectionObserver = globalThis.IntersectionObserver;
  globalThis.IntersectionObserver = class {
    constructor(callback: IntersectionObserverCallback, init?: IntersectionObserverInit) {
      notify = callback;
      options = init;
    }
    observe = observe;
    unobserve = vi.fn();
    disconnect = disconnect;
    takeRecords = () => [];
    root = null;
    rootMargin = "";
    thresholds = [];
  };

  try {
    const app = createApp();
    const host = document.createElement("div");
    const onIntersection = vi.fn();
    const root = app.render(
      <IntersectionTracker rootMargin={[10, 20]} threshold={[0, 1]} onIntersection={onIntersection}>
        <span>Visible</span>
      </IntersectionTracker>,
      host,
    );
    const wrapper = host.querySelector("[intersection-tracker]");
    expect(observe).toHaveBeenCalledWith(wrapper);
    expect(options?.rootMargin).toBe("20px 10px 20px 10px");
    expect(host.textContent).toBe("Visible");

    const entry = { isIntersecting: true, intersectionRatio: 1 } as IntersectionObserverEntry;
    notify?.([entry], {} as IntersectionObserver);
    expect(onIntersection).toHaveBeenCalledWith(entry);

    root.dispose();
    expect(disconnect).toHaveBeenCalled();
    app.dispose();
  } finally {
    globalThis.IntersectionObserver = OriginalIntersectionObserver;
  }
});
