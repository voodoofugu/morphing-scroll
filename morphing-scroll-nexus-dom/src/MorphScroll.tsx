import { component, onCleanup, store, type LiveValue, type Renderable, type VNode } from "nexus-dom";
import placeUniformObjects from "../../src/helpers/placeUniformObjects";

type Vec2 = [x: number, y: number];
type ObjectDimension = number | "full" | "auto";

type IdentifiedItem = { id: string | number };

type BaseProps = {
  className?: string;
  direction?: "x" | "y";
  size: number | Vec2 | "auto";
  objects?: {
    size?: number | [x: ObjectDimension, y: ObjectDimension];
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

/** Fixed-size object scrolling with the shared uniform placement algorithm. */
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
  if (direction !== "x" && direction !== "y") {
    throw new Error('MorphScroll 0.1 supports direction "x" or "y".');
  }
  if (render && render !== "virtual" && render.mode !== "virtual") {
    throw new Error('MorphScroll 0.1 supports render: "virtual" only.');
  }
  if (liveItems && !renderItem) {
    throw new Error("MorphScroll renderItem is required when items is provided.");
  }
  const autoSize = size === "auto";
  const [width, height] = autoSize ? [0, 0] : pair(size);
  const requestedObjectSize = objects?.size ?? (direction === "x"
    ? ["auto", "full"] as const
    : ["full", "auto"] as const);
  const [widthOption, heightOption] = typeof requestedObjectSize === "number"
    ? [requestedObjectSize, requestedObjectSize]
    : requestedObjectSize;
  const fullWidth = widthOption === "full";
  const fullHeight = heightOption === "full";
  const autoWidth = widthOption === "auto";
  const autoHeight = heightOption === "auto";
  const flowLayout = direction === "x" ? autoWidth : autoHeight;
  const objectWidth = typeof widthOption === "number" ? widthOption : 0;
  const objectHeight = typeof heightOption === "number" ? heightOption : 0;
  const [gapX, gapY] = pair(objects?.gap ?? 0);
  const [initialX, initialY] = pair(initialPosition);
  if ((direction === "x" && fullWidth) || (direction === "y" && fullHeight)) {
    throw new Error('MorphScroll objects.size "full" is supported only across the scroll axis.');
  }
  if ((direction === "x" && autoHeight) || (direction === "y" && autoWidth)) {
    throw new Error('MorphScroll objects.size "auto" is supported only along the scroll axis.');
  }
  if (![widthOption, heightOption].every((value) => value === "full" || value === "auto" || Number.isFinite(value) && value > 0) ||
      (!autoSize && ![width, height].every((value) => Number.isFinite(value) && value > 0))) {
    throw new Error('MorphScroll requires positive pixel sizes; size may be "auto", and objects.size may use "full" or "auto".');
  }
  if (![gapX, gapY, initialX, initialY].every(Number.isFinite)) {
    throw new Error("MorphScroll gap and initialPosition must contain finite pixel values.");
  }
  const items = liveItems ? [] : objectChildren(children);
  const boxes = flowLayout ? [] : placeUniformObjects({
    total: items.length,
    direction,
    order: direction === "x" ? "column" : "row",
    align: "start",
    perDirection: [1, 1],
    size: [objectWidth, objectHeight],
    gap: [gapY, gapX],
  });
  const last = boxes[boxes.length - 1];
  const contentWidth = direction === "x"
    ? flowLayout ? "max-content" : `${last?.right ?? 0}px`
    : fullWidth ? "100%" : `${objectWidth}px`;
  const contentHeight = direction === "y"
    ? flowLayout ? "max-content" : `${last?.bottom ?? 0}px`
    : fullHeight ? "100%" : `${objectHeight}px`;
  const virtual = render === "virtual" ? { rootMargin: 0 } : render;
  const rootMargin = virtual?.rootMargin ?? 0;
  if (!Number.isFinite(rootMargin) || rootMargin < 0) {
    throw new Error("MorphScroll render.rootMargin must be a non-negative pixel value.");
  }
  const step = direction === "x" ? objectWidth + gapX : objectHeight + gapY;
  if (virtual && flowLayout) {
    throw new Error('MorphScroll virtual rendering requires a numeric objects.size along the scroll axis.');
  }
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
  const visibleAt = (position: number, viewportSize: number): (string | number)[] => {
    if (!virtual && !liveItems) return [];
    const list = liveItems ? liveList() : undefined;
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
      visible: visibleAt(direction === "x" ? initialX : initialY, direction === "x" ? width : height) as readonly (string | number)[],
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
    const nextVisible = visibleAt(
      direction === "x" ? element.scrollLeft : element.scrollTop,
      direction === "x" ? element.clientWidth || width : element.clientHeight || height,
    );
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
    const box = boxes[index];
    return (
      <div
        className="ms-object-box"
        ms-child={index + 1}
        style={{
          position: flowLayout ? "relative" : "absolute",
          width: fullWidth ? "100%" : autoWidth ? "max-content" : `${objectWidth}px`,
          height: fullHeight ? "100%" : autoHeight ? "max-content" : `${objectHeight}px`,
          flex: flowLayout ? "none" : undefined,
          transform: box ? `translate(${box.left}px, ${box.top}px)` : undefined,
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
    const flowStyle = {
      position: "relative",
      width: fullWidth ? "100%" : autoWidth ? "max-content" : `${objectWidth}px`,
      height: fullHeight ? "100%" : autoHeight ? "max-content" : `${objectHeight}px`,
      flex: "none",
    };
    return (
      <div
        className="ms-object-box"
        ms-child={index.map((value) => value + 1)}
        style={flowLayout ? flowStyle : index.map((value) => ({
          position: "absolute",
          width: fullWidth ? "100%" : `${objectWidth}px`,
          height: fullHeight ? "100%" : `${objectHeight}px`,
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
        display: flowLayout ? "flex" : undefined,
        flexDirection: flowLayout ? direction === "x" ? "row" : "column" : undefined,
        gap: flowLayout ? `${direction === "x" ? gapX : gapY}px` : undefined,
        width: direction === "x" ? flowLayout ? "max-content" : `${Math.max(0, list.length * step - gapX)}px` : fullWidth ? "100%" : `${objectWidth}px`,
        height: direction === "y" ? flowLayout ? "max-content" : `${Math.max(0, list.length * step - gapY)}px` : fullHeight ? "100%" : `${objectHeight}px`,
        minWidth: direction === "x" ? "100%" : undefined,
        minHeight: direction === "y" ? "100%" : undefined,
      }))
    : {
        position: "relative",
        display: flowLayout ? "flex" : undefined,
        flexDirection: flowLayout ? direction === "x" ? "row" : "column" : undefined,
        gap: flowLayout ? `${direction === "x" ? gapX : gapY}px` : undefined,
        width: contentWidth,
        height: contentHeight,
        minWidth: direction === "x" ? "100%" : undefined,
        minHeight: direction === "y" ? "100%" : undefined,
      };

  const View = component(
    ({ $, acts, state }) => (
      <div morph-scroll="" className={className} style={{ position: "relative", width: autoSize ? "100%" : `${width}px`, height: autoSize ? "100%" : `${height}px` }}>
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
