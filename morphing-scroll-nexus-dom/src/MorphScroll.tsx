import { component, onCleanup, store, type Renderable, type VNode } from "nexus-dom";
import placeUniformObjects from "../../src/helpers/placeUniformObjects.js";

type Vec2 = [x: number, y: number];

export type MorphScrollProps = {
  className?: string;
  children?: Renderable;
  direction?: "x" | "y";
  size: number | Vec2;
  objects: {
    size: number | Vec2;
    gap?: number | Vec2;
  };
  render?: "virtual" | { mode: "virtual"; rootMargin?: number };
  initialPosition?: number | Vec2;
  onScrollPosition?: (
    left: number,
    top: number,
    max: { x: number; y: number },
    overscroll: { x: number; y: number },
  ) => void;
};

const pair = (value: number | Vec2): Vec2 =>
  typeof value === "number" ? [value, value] : value;

const objectChildren = (children: Renderable): VNode[] => {
  const result: VNode[] = [];
  const visit = (child: Renderable): void => {
    if (Array.isArray(child)) {
      child.forEach(visit);
      return;
    }
    if (!child || typeof child !== "object" || !("kind" in child)) return;
    if (child.kind === "fragment") {
      visit(child.props.children as Renderable);
      return;
    }
    if (child.kind !== "element" && child.kind !== "component") {
      throw new Error(
        "MorphScroll currently accepts static JSX objects only. Reactive collections need the upcoming list renderer.",
      );
    }
    result.push(child as VNode);
  };
  visit(children);
  return result;
};

/**
 * Fixed-size scroll slice. Layout uses the same uniform placement algorithm
 * as the React renderer; further modes will be added against behavior tests.
 */
export function MorphScroll({
  className,
  children,
  direction = "y",
  size,
  objects,
  render,
  initialPosition = 0,
  onScrollPosition,
}: MorphScrollProps) {
  const [width, height] = pair(size);
  const [objectWidth, objectHeight] = pair(objects.size);
  const [gapX, gapY] = pair(objects.gap ?? 0);
  const [initialX, initialY] = pair(initialPosition);
  const items = objectChildren(children);
  const boxes = placeUniformObjects({
    total: items.length,
    direction,
    order: direction === "x" ? "column" : "row",
    align: "start",
    perDirection: [1, 1],
    size: [objectWidth, objectHeight],
    gap: [gapY, gapX],
  });
  const last = boxes[boxes.length - 1];
  const contentWidth = direction === "x" ? (last?.right ?? 0) : Math.max(width, objectWidth);
  const contentHeight = direction === "y" ? (last?.bottom ?? 0) : Math.max(height, objectHeight);
  const virtual = render === "virtual" ? { rootMargin: 0 } : render;
  const rootMargin = virtual?.rootMargin ?? 0;
  const step = direction === "x" ? objectWidth + gapX : objectHeight + gapY;
  if (virtual && step <= 0) {
    throw new Error("MorphScroll virtual rendering requires a positive object step.");
  }
  const visibleAt = (position: number): number[] => {
    if (!virtual) return [];
    const viewportSize = direction === "x" ? width : height;
    const first = Math.max(0, Math.floor((position - rootMargin) / step));
    const end = Math.min(items.length, Math.ceil((position + viewportSize + rootMargin) / step));
    return Array.from({ length: Math.max(0, end - first) }, (_, offset) => first + offset);
  };

  const local = store({
    state: {
      left: initialX,
      top: initialY,
      maxX: 0,
      maxY: 0,
      visible: visibleAt(direction === "x" ? initialX : initialY) as readonly number[],
    },
    acts: ({ set }) => ({
      report(position: { left: number; top: number; maxX: number; maxY: number; visible: readonly number[] }) {
        set(position);
      },
    }),
  });
  let viewport: HTMLDivElement | null = null;
  let observer: ResizeObserver | undefined;

  const updatePosition = (
    element: HTMLDivElement,
    previousVisible: readonly number[],
    set: (next: { left: number; top: number; maxX: number; maxY: number; visible: readonly number[] }) => void,
  ) => {
    const nextVisible = visibleAt(direction === "x" ? element.scrollLeft : element.scrollTop);
    const visible = nextVisible.length === previousVisible.length &&
      nextVisible.every((index, offset) => index === previousVisible[offset])
      ? previousVisible
      : nextVisible;
    const position = {
      left: element.scrollLeft,
      top: element.scrollTop,
      maxX: Math.max(0, element.scrollWidth - element.clientWidth),
      maxY: Math.max(0, element.scrollHeight - element.clientHeight),
      visible,
    };
    set(position);
    onScrollPosition?.(position.left, position.top, {
      x: position.maxX,
      y: position.maxY,
    }, { x: 0, y: 0 });
  };

  onCleanup(() => observer?.disconnect());

  const draw = (child: VNode, index: number) => {
    const box = boxes[index]!;
    return (
      <div
        className="ms-object-box"
        ms-child={index + 1}
        style={{
          position: "absolute",
          width: `${objectWidth}px`,
          height: `${objectHeight}px`,
          transform: `translate(${box.left}px, ${box.top}px)`,
        }}
      >
        {child}
      </div>
    );
  };

  const View = component(
    ({ $, acts, state }) => (
      <div morph-scroll="" className={className} style={{ position: "relative", width: `${width}px`, height: `${height}px` }}>
        <div className="ms-content" style={{ width: "100%", height: "100%" }}>
          <div
            className="ms-viewport"
            tabIndex={0}
            style={{
              width: "100%",
              height: "100%",
              overflowX: direction === "x" ? "auto" : "hidden",
              overflowY: direction === "y" ? "auto" : "hidden",
              direction: "ltr",
            }}
            ref={(node) => {
              observer?.disconnect();
              observer = undefined;
              viewport = node as HTMLDivElement | null;
              if (!viewport) return;
              viewport.scrollLeft = state.left;
              viewport.scrollTop = state.top;
              const current = viewport;
              const report = () => updatePosition(current, state.visible, acts.report);
              if (typeof ResizeObserver !== "undefined") {
                observer = new ResizeObserver(report);
                observer.observe(current);
              }
              report();
            }}
            onScroll={(event) => {
              const element = event.currentTarget as HTMLDivElement;
              updatePosition(element, state.visible, acts.report);
            }}
            onWheel={(event) => {
              if (direction !== "x") return;
              const wheel = event as WheelEvent;
              if (wheel.deltaX !== 0 || wheel.deltaY === 0 || !viewport) return;
              viewport.scrollLeft += wheel.deltaY;
              wheel.preventDefault();
            }}
          >
            <div
              className="ms-objects-wrapper"
              style={{ position: "relative", width: `${contentWidth}px`, height: `${contentHeight}px` }}
            >
              {virtual
                ? $.visible.each((index) => {
                    const position = index.get();
                    const child = items[position];
                    return child ? draw(child, position) : null;
                  })
                : items.map(draw)}
            </div>
          </div>
        </div>
      </div>
    ),
    [local],
  );

  return <View />;
}
