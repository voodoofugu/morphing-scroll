import { component, onCleanup, store, type LiveValue, type Renderable, type VNode } from "nexus-dom";
import placeUniformObjects from "../../src/helpers/placeUniformObjects";

type Vec2 = [x: number, y: number];

type IdentifiedItem = { id: string | number };

type BaseProps = {
  className?: string;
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

export type MorphScrollProps<Item extends IdentifiedItem = IdentifiedItem> =
  BaseProps & (
    | { children?: Renderable; items?: never; renderItem?: never }
    | {
        items: LiveValue<readonly Item[]>;
        renderItem: (item: LiveValue<Item>, index: LiveValue<number>) => Renderable;
        children?: never;
      }
  );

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
        "MorphScroll children must be static JSX objects. Use items and renderItem for a reactive collection.",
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
export function MorphScroll<Item extends IdentifiedItem>({
  className,
  children,
  items: liveItems,
  renderItem,
  direction = "y",
  size,
  objects,
  render,
  initialPosition = 0,
  onScrollPosition,
}: MorphScrollProps<Item>) {
  if (size === undefined) {
    throw new Error("MorphScroll size is required.");
  }
  if (!objects || objects.size === undefined) {
    throw new Error("MorphScroll objects.size is required.");
  }
  if (direction !== "x" && direction !== "y") {
    throw new Error('MorphScroll 0.1 supports direction "x" or "y".');
  }
  if (render && render !== "virtual" && render.mode !== "virtual") {
    throw new Error('MorphScroll 0.1 supports render: "virtual" only.');
  }
  if (liveItems && !renderItem) {
    throw new Error("MorphScroll renderItem is required when items is provided.");
  }
  const [width, height] = pair(size);
  const [objectWidth, objectHeight] = pair(objects.size);
  const [gapX, gapY] = pair(objects.gap ?? 0);
  const [initialX, initialY] = pair(initialPosition);
  if (![width, height, objectWidth, objectHeight].every((value) => Number.isFinite(value) && value > 0)) {
    throw new Error("MorphScroll size and objects.size must contain positive pixel values.");
  }
  if (![gapX, gapY, initialX, initialY].every(Number.isFinite)) {
    throw new Error("MorphScroll gap and initialPosition must contain finite pixel values.");
  }
  const items = liveItems ? [] : objectChildren(children);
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
  if (!Number.isFinite(rootMargin) || rootMargin < 0) {
    throw new Error("MorphScroll render.rootMargin must be a non-negative pixel value.");
  }
  const step = direction === "x" ? objectWidth + gapX : objectHeight + gapY;
  if (virtual && step <= 0) {
    throw new Error("MorphScroll virtual rendering requires a positive object step.");
  }
  let indexedList: readonly Item[] | undefined;
  let indexes = new Map<string | number, number>();
  const liveList = () => {
    const list = liveItems!.get();
    if (list !== indexedList) {
      const next = new Map<string | number, number>();
      list.forEach((item, index) => {
        if (next.has(item.id)) {
          throw new Error(`MorphScroll items must have unique ids. Duplicate: ${String(item.id)}`);
        }
        next.set(item.id, index);
      });
      indexedList = list;
      indexes = next;
    }
    return list;
  };
  const visibleAt = (position: number): (string | number)[] => {
    if (!virtual && !liveItems) return [];
    const list = liveItems ? liveList() : undefined;
    const viewportSize = direction === "x" ? width : height;
    const first = virtual ? Math.max(0, Math.floor((position - rootMargin) / step)) : 0;
    const end = virtual
      ? Math.min(list?.length ?? items.length, Math.ceil((position + viewportSize + rootMargin) / step))
      : (list?.length ?? items.length);
    return Array.from({ length: Math.max(0, end - first) }, (_, offset) => {
      const index = first + offset;
      return list ? list[index]!.id : index;
    });
  };

  const local = store({
    state: {
      left: initialX,
      top: initialY,
      maxX: 0,
      maxY: 0,
      visible: visibleAt(direction === "x" ? initialX : initialY) as readonly (string | number)[],
    },
    acts: ({ set }) => ({
      report(position: { left: number; top: number; maxX: number; maxY: number; visible: readonly (string | number)[] }) {
        set(position);
      },
    }),
  });
  let viewport: HTMLDivElement | null = null;
  let observer: ResizeObserver | undefined;
  let unsubscribeItems: (() => void) | undefined;

  const updatePosition = (
    element: HTMLDivElement,
    previousVisible: readonly (string | number)[],
    set: (next: { left: number; top: number; maxX: number; maxY: number; visible: readonly (string | number)[] }) => void,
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

  onCleanup(() => {
    observer?.disconnect();
    unsubscribeItems?.();
  });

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
  const liveRow = (id: string | number) => {
    if (!liveItems || !renderItem) return null;
    liveList();
    if (!indexes.has(id)) return null;
    let lastIndex = indexes.get(id) ?? 0;
    let lastItem = liveList()[lastIndex]!;
    const index = liveItems.map(() => {
      liveList();
      lastIndex = indexes.get(id) ?? lastIndex;
      return lastIndex;
    });
    const item = liveItems.map(() => {
      liveList();
      lastItem = liveList()[indexes.get(id) ?? lastIndex] ?? lastItem;
      return lastItem;
    });
    return (
      <div
        className="ms-object-box"
        ms-child={index.map((value) => value + 1)}
        style={index.map((value) => ({
          position: "absolute",
          width: `${objectWidth}px`,
          height: `${objectHeight}px`,
          transform: direction === "x"
            ? `translate(${value * step}px, 0px)`
            : `translate(0px, ${value * step}px)`,
        }))}
      >
        {renderItem(item, index)}
      </div>
    );
  };
  const wrapperStyle = liveItems
    ? liveItems.map((list) => ({
        position: "relative",
        width: `${direction === "x" ? Math.max(0, list.length * step - gapX) : Math.max(width, objectWidth)}px`,
        height: `${direction === "y" ? Math.max(0, list.length * step - gapY) : Math.max(height, objectHeight)}px`,
      }))
    : { position: "relative", width: `${contentWidth}px`, height: `${contentHeight}px` };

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
              unsubscribeItems?.();
              unsubscribeItems = undefined;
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
              if (liveItems) unsubscribeItems = liveItems.subscribe(report);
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
              style={wrapperStyle}
            >
              {liveItems
                ? $.visible.each((id) => liveRow(id.get()))
                : virtual
                ? $.visible.each((index) => {
                    const position = Number(index.get());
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
