import { onCleanup, type Renderable } from "nexus-dom";

export type ResizeTrackerProps = {
  className?: string;
  children?: Renderable;
  style?: Record<string, string | number | undefined>;
  measure?: "inner" | "outer" | "all";
  onResize?: (rect: Partial<DOMRectReadOnly>) => void;
};

/** Observes the content-box size of its wrapper. */
export function ResizeTracker({
  className,
  children,
  style,
  measure = "inner",
  onResize,
}: ResizeTrackerProps) {
  let observer: ResizeObserver | undefined;

  const measureStyle = {
    inner: { width: "max-content", height: "max-content" },
    outer: { width: "100%", height: "100%" },
    all: {
      minWidth: "100%",
      minHeight: "100%",
      width: "max-content",
      height: "max-content",
    },
  }[measure];

  onCleanup(() => observer?.disconnect());

  return (
    <div
      resize-tracker=""
      className={className}
      style={{ willChange: "width, height", ...measureStyle, ...style }}
      ref={(node) => {
        observer?.disconnect();
        observer = undefined;
        if (!node) return;
        observer = new ResizeObserver((entries) => {
          for (const entry of entries) onResize?.(entry.contentRect);
        });
        observer.observe(node);
      }}
    >
      {children}
    </div>
  );
}
