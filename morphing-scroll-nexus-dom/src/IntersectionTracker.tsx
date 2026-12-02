import { onCleanup, type Renderable } from "nexus-dom";
import argsFormatter from "../../src/helpers/argsFormatter.js";

type RootMargin =
  | number
  | [x: number, y: number]
  | [top: number, right: number, bottom: number, left: number];

export type IntersectionTrackerProps = {
  className?: string;
  children?: Renderable;
  style?: Record<string, string | number | undefined>;
  root?: Element | null;
  rootMargin?: RootMargin;
  threshold?: number | number[];
  onIntersection?: (entry: IntersectionObserverEntry) => void;
};

/** Watches intersection without hiding or replacing its children. */
export function IntersectionTracker({
  className,
  children,
  style,
  root,
  rootMargin,
  threshold,
  onIntersection,
}: IntersectionTrackerProps) {
  let observer: IntersectionObserver | undefined;
  const margin = rootMargin === undefined
    ? undefined
    : argsFormatter(rootMargin).map((value) => `${value}px`).join(" ");

  onCleanup(() => observer?.disconnect());

  return (
    <div
      intersection-tracker=""
      className={className}
      style={style}
      ref={(node) => {
        observer?.disconnect();
        observer = undefined;
        if (!node) return;
        observer = new IntersectionObserver(
          ([entry]) => {
            if (entry) onIntersection?.(entry);
          },
          { root, rootMargin: margin, threshold },
        );
        observer.observe(node);
      }}
    >
      {children}
    </div>
  );
}
