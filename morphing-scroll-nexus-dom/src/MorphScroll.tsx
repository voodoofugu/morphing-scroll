import { component, onCleanup, store, type LiveValue, type Renderable, type VNode } from "nexus-dom";
import placeUniformObjects from "../../src/helpers/placeUniformObjects";
import { createObjectPageLayout, createViewportPageModel, type PageModel } from "../../src/helpers/createPageModel";
import { shiftSliderWindow, sliderWindowLimit, sliderWindowPages } from "../../src/helpers/sliderWindow";
import { VariableAxisLayout } from "./variableAxisLayout.js";
import { nativeWheelHasPriority } from "../../src/helpers/gestureRelay";
import createPointerRuntime, { type PointerRuntime } from "../../src/helpers/createPointerRuntime";
import handleMouseOrTouch from "../../src/helpers/handleMouseOrTouch";
import createSchedulerRAF from "../../src/helpers/createSchedulerRAF";
import createTasks from "../../src/helpers/createTasks";

type Vec2 = [x: number, y: number];
type ObjectDimension = number | "full" | "auto" | "firstChild";
type Align = "start" | "center" | "end";
type WrapperSize = number | "full";
export type WrapperConfig = {
  margin?: number | Vec2 | [top: number, right: number, bottom: number, left: number];
  minSize?: WrapperSize | [x: WrapperSize, y: WrapperSize];
  align?: Align | [x: Align, y: Align];
};
type BarOptions = { element: Renderable; edgeGap?: number; trackGap?: number; thumbMinSize?: number; reverse?: boolean; showOnHover?: boolean; maxItems?: number };
type BarConfig = Renderable | BarOptions;
type ArrowOptions = { element?: Renderable; size?: number; reserveSpace?: boolean };
type ArrowConfig = Renderable | ArrowOptions;
type EdgeOptions = { element?: Renderable; size?: number };
type Metrics = { firstWidth: number; firstHeight: number; viewportWidth: number; viewportHeight: number };
type BarMetrics = { position: number; max: number; viewport: number };
type ControlName = "wheel" | "drag" | "keys" | "arrows";
type KeysConfig = { mode?: "pan" | "step" | "focus"; step?: number };
type ControlsOptions = { arrows?: ArrowConfig; bar?: BarConfig; drag?: boolean; wheel?: boolean | { changeDirection?: boolean; changeDirectionBtn?: string | string[] }; keys?: boolean | KeysConfig };

type IdentifiedItem = { id: string | number };
type ScrollTarget = null | number | "end" | [null | number | "end", null | number | "end"];

export type MorphScrollHandle = {
  scrollTo(target: ScrollTarget, options?: { duration?: number }): void;
  scrollToObject(target: number | string, options?: { duration?: number; align?: Align; reason?: string }): void;
  step(side: "top" | "right" | "bottom" | "left", options?: { reason?: string }): void;
  pan(delta: { x?: number; y?: number }, options?: { duration?: number; reason?: string }): void;
  moveFocus(side: "top" | "right" | "bottom" | "left", options?: { duration?: number; reason?: string }): void;
};

export type NavigateEvent = { reason: string; axis: "x" | "y"; from: number; to: number };

type HandleRef = ((handle: MorphScrollHandle | null) => void) | { current: MorphScrollHandle | null };

type BaseProps = {
  className?: string;
  ref?: HandleRef;
  direction?: "x" | "y" | "hybrid";
  fromRight?: boolean;
  mode?: "scroll" | "slider" | "sliderMenu";
  pages?: "viewport" | "object" | { basis: "viewport" | "object"; align?: Align };
  controls?: ControlsOptions | readonly ControlName[];
  size: number | Vec2 | "auto";
  wrapper?: WrapperConfig;
  objects?: {
    size?: number | [x: ObjectDimension, y: ObjectDimension];
    gap?: number | Vec2;
    lines?: number;
    order?: "row" | "column";
    align?: Align;
    empty?: "clear" | "fallback" | { mode: "clear" | "fallback"; clickTrigger?: string | { selector: string; delay?: number } };
  };
  render?: "virtual" | "lazy" | { mode: "virtual" | "lazy"; rootMargin?: number; deferLoadOnScroll?: boolean };
  fallback?: Renderable | { loading?: Renderable; empty?: Renderable };
  trackVisibility?: boolean;
  edge?: boolean | Renderable | EdgeOptions;
  initialPosition?: number | "end" | [number | "end", number | "end"];
  stickToEnd?: boolean | [boolean, boolean];
  onScrollPosition?: (
    left: number,
    top: number,
    max: { x: number; y: number },
    overscroll: { x: number; y: number },
  ) => void;
  onScrollingChange?: (moving: boolean) => void;
  onNavigate?: (event: NavigateEvent) => void;
  onRenderedKeysChange?: (keys: string[]) => void;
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

const isBarOptions = (value: BarConfig): value is BarOptions =>
  typeof value === "object" && value !== null && !Array.isArray(value) &&
  "element" in value && !("kind" in value);

const isControlList = (value: ControlsOptions | readonly ControlName[] | undefined): value is readonly ControlName[] =>
  Array.isArray(value);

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

/** One-axis scrolling with static JSX or keyed live objects. */
export function MorphScroll<Item extends IdentifiedItem>({
  className,
  ref: handleRef,
  children,
  items: liveItems,
  renderItem,
  direction = "y",
  fromRight = false,
  mode = "scroll",
  pages,
  controls: controlInput,
  size,
  wrapper,
  objects,
  render,
  trackVisibility = false,
  edge,
  initialPosition = 0,
  stickToEnd = false,
  onScrollPosition,
  onScrollingChange,
  onNavigate,
  onRenderedKeysChange,
  fallback,
}: MorphScrollProps<Item>) {
  if (size === undefined) {
    throw new Error("MorphScroll size is required.");
  }
  if (direction !== "x" && direction !== "y" && direction !== "hybrid") {
    throw new Error('MorphScroll direction must be "x", "y", or "hybrid".');
  }
  if (mode !== "scroll" && mode !== "slider" && mode !== "sliderMenu") {
    throw new Error('MorphScroll supports mode "scroll", "slider", or "sliderMenu".');
  }
  const controls: ControlsOptions = isControlList(controlInput)
    ? { wheel: controlInput.includes("wheel"), drag: controlInput.includes("drag"),
        keys: controlInput.includes("keys"), arrows: controlInput.includes("arrows") }
    : controlInput ?? {};
  if (direction === "hybrid" && (mode !== "scroll" ||
      controls.bar && controls.bar !== true || controls.arrows ||
      size === "auto" ||
      typeof objects?.size !== "number" &&
        (!Array.isArray(objects?.size) || objects.size.some((value) => typeof value !== "number")))) {
    throw new Error('MorphScroll hybrid currently requires fixed-size objects in scroll mode without custom bars or arrows.');
  }
  const wheelEnabled = controls.wheel === undefined ? mode === "scroll" : Boolean(controls.wheel);
  const wheelConfig = typeof controls.wheel === "object" ? controls.wheel : undefined;
  if (wheelConfig?.changeDirection && direction !== "hybrid") {
    throw new Error('MorphScroll controls.wheel.changeDirection requires direction="hybrid".');
  }
  const flipCombos = wheelConfig?.changeDirection ?
    (wheelConfig.changeDirectionBtn === undefined ? ["ShiftLeft", "ShiftRight"]
      : Array.isArray(wheelConfig.changeDirectionBtn) ? wheelConfig.changeDirectionBtn : [wheelConfig.changeDirectionBtn])
      .map((entry) => entry.split("+").map((code) => code.trim()).filter(Boolean)).filter((combo) => combo.length > 0) : [];
  const flipsWheel = (event: WheelEvent, heldKeys: ReadonlySet<string>) => flipCombos.some((combo) => combo.every((code) => {
    if (code === "ShiftLeft" || code === "ShiftRight") return event.shiftKey;
    if (code === "ControlLeft" || code === "ControlRight") return event.ctrlKey;
    if (code === "AltLeft" || code === "AltRight") return event.altKey;
    if (code === "MetaLeft" || code === "MetaRight") return event.metaKey;
    return heldKeys.has(code);
  }));
  const keysEnabled = controlInput === undefined || Boolean(controls.keys);
  const keysConfig = typeof controls.keys === "object" ? controls.keys : undefined;
  const keysMode = keysConfig?.mode ?? (mode === "scroll" ? "pan" : "step");
  const keyStep = keysConfig?.step ?? 40;
  if (!(["pan", "step", "focus"] as const).includes(keysMode) || !Number.isFinite(keyStep) || keyStep <= 0) {
    throw new Error("MorphScroll controls.keys requires a valid mode and positive step.");
  }
  const pageMode = mode !== "scroll";
  const objectPages = pageMode && (pages === "object" || typeof pages === "object" && pages.basis === "object");
  const viewportPages = pageMode && !objectPages;
  if (!pageMode && pages) {
    throw new Error("MorphScroll pages requires a slider mode.");
  }
  if (pages && pages !== "viewport" && pages !== "object" &&
      (pages.basis !== "viewport" && pages.basis !== "object" ||
        pages.align !== undefined && !["start", "center", "end"].includes(pages.align))) {
    throw new Error('MorphScroll pages requires basis "viewport" or "object" and a valid align value.');
  }
  if (render && render !== "virtual" && render !== "lazy" && render.mode !== "virtual" && render.mode !== "lazy") {
    throw new Error('MorphScroll render mode must be "virtual" or "lazy".');
  }
  const emptyMode = typeof objects?.empty === "string" ? objects.empty : objects?.empty?.mode;
  const edgeOptions = edge && typeof edge === "object" && !Array.isArray(edge) &&
    !("kind" in edge) && !("get" in edge)
    ? edge as EdgeOptions : undefined;
  const edgeElement: Renderable = edgeOptions ? edgeOptions.element : edge === true ? undefined : edge as Renderable;
  const edgeSize = edgeOptions?.size;
  if (edgeSize !== undefined && (!Number.isFinite(edgeSize) || edgeSize <= 0)) {
    throw new Error("MorphScroll edge.size must be a positive pixel value.");
  }
  if (liveItems && !renderItem) {
    throw new Error("MorphScroll renderItem is required when items is provided.");
  }
  const autoSize = size === "auto";
  const reverseX = fromRight && direction !== "y";
  const [width, height] = autoSize ? [0, 0] : pair(size);
  const requestedObjectSize = objects?.size ?? (viewportPages
    ? ["full", "full"] as const
    : direction === "x" ? ["auto", "full"] as const : ["full", "auto"] as const);
  const [widthOption, heightOption] = typeof requestedObjectSize === "number"
    ? [requestedObjectSize, requestedObjectSize]
    : requestedObjectSize;
  const fullWidth = widthOption === "full";
  const fullHeight = heightOption === "full";
  const autoWidth = widthOption === "auto";
  const autoHeight = heightOption === "auto";
  const firstWidth = widthOption === "firstChild";
  const firstHeight = heightOption === "firstChild";
  const measured = firstWidth || firstHeight;
  const flowLayout = measured || (direction === "x" ? autoWidth || fullWidth : autoHeight || fullHeight);
  if (emptyMode === "clear" && (measured || pageMode)) {
    throw new Error('MorphScroll objects.empty "clear" currently requires scroll mode without first-child sizing.');
  }
  const objectWidth = typeof widthOption === "number" ? widthOption : 0;
  const objectHeight = typeof heightOption === "number" ? heightOption : 0;
  const [gapX, gapY] = pair(objects?.gap ?? 0);
  const lines = objects?.lines;
  const objectOrder = objects?.order ?? "row";
  const objectAlign = objects?.align ?? "start";
  const [marginTop, marginRight, marginBottom, marginLeft] = typeof wrapper?.margin === "number"
    ? [wrapper.margin, wrapper.margin, wrapper.margin, wrapper.margin]
    : wrapper?.margin?.length === 2
      ? [wrapper.margin[1], wrapper.margin[0], wrapper.margin[1], wrapper.margin[0]]
      : wrapper?.margin ?? [0, 0, 0, 0];
  const marginBefore = direction === "x" ? reverseX ? marginRight : marginLeft : marginTop;
  const marginAfter = direction === "x" ? reverseX ? marginLeft : marginRight : marginBottom;
  const [alignX, alignY] = typeof wrapper?.align === "string"
    ? [wrapper.align, wrapper.align]
    : wrapper?.align ?? ["start", "start"];
  const [initialX, initialY] = typeof initialPosition === "string"
    ? [initialPosition, initialPosition]
    : typeof initialPosition === "number" ? [initialPosition, initialPosition] : initialPosition;
  const [stickX, stickY] = Array.isArray(stickToEnd) ? stickToEnd : [stickToEnd, stickToEnd];
  const stickAxis = direction === "x" ? stickX : stickY;
  const initialAxis = direction === "x" ? initialX : initialY;
  if (((direction === "x" && fullWidth) || (direction === "y" && fullHeight)) && !viewportPages) {
    throw new Error('MorphScroll objects.size "full" along the scroll axis requires viewport pages.');
  }
  if (viewportPages && !(direction === "x" ? fullWidth : fullHeight)) {
    throw new Error('MorphScroll viewport pages require objects.size "full" along the scroll axis.');
  }
  if ((direction === "x" && autoHeight) || (direction === "y" && autoWidth)) {
    throw new Error('MorphScroll objects.size "auto" is supported only along the scroll axis.');
  }
  if (measured && liveItems) {
    throw new Error('MorphScroll objects.size "firstChild" currently requires static JSX children.');
  }
  if (objectPages && (liveItems || !(direction === "x" ? firstWidth : firstHeight))) {
    throw new Error('MorphScroll object pages currently require static children measured with "firstChild" along the scroll axis.');
  }
  if (pageMode && liveItems) {
    throw new Error("MorphScroll slider modes currently require static JSX children.");
  }
  const barConfig = controls?.bar && controls.bar !== true
    ? isBarOptions(controls.bar)
      ? { element: controls.bar.element, edgeGap: controls.bar.edgeGap ?? 0,
          trackGap: controls.bar.trackGap ?? 0, thumbMinSize: controls.bar.thumbMinSize ?? 24,
          reverse: controls.bar.reverse ?? false, showOnHover: controls.bar.showOnHover ?? false,
          maxItems: controls.bar.maxItems }
      : { element: controls.bar, edgeGap: 0, trackGap: 0, thumbMinSize: 24, reverse: false, showOnHover: false, maxItems: undefined }
    : undefined;
  const nativeBar = controls?.bar === true;
  const barOnLeft = fromRight !== Boolean(barConfig?.reverse);
  const markerConfig = pageMode ? barConfig : undefined;
  const thumbConfig = !pageMode ? barConfig : undefined;
  if (thumbConfig && Array.isArray(thumbConfig.element)) {
    throw new Error("MorphScroll scroll bar requires one thumb element.");
  }
  if (barConfig && (!Number.isFinite(barConfig.edgeGap) || !Number.isFinite(barConfig.trackGap) ||
      barConfig.trackGap < 0 || !Number.isFinite(barConfig.thumbMinSize) || barConfig.thumbMinSize <= 0 ||
      typeof barConfig.reverse !== "boolean" || typeof barConfig.showOnHover !== "boolean")) {
    throw new Error("MorphScroll controls.bar requires a finite edgeGap, non-negative trackGap, and positive thumbMinSize.");
  }
  const arrowConfig = controls?.arrows && typeof controls.arrows === "object" && !Array.isArray(controls.arrows) && !("kind" in controls.arrows) && !("get" in controls.arrows)
    ? controls.arrows as ArrowOptions
    : undefined;
  const arrowElement: Renderable = arrowConfig ? arrowConfig.element : controls?.arrows === true ? undefined : controls?.arrows as Renderable;
  if (arrowConfig?.size !== undefined && (!Number.isFinite(arrowConfig.size) || arrowConfig.size <= 0)) {
    throw new Error("MorphScroll controls.arrows.size must be a positive pixel value.");
  }
  const arrowSize = arrowConfig?.size ?? 40;
  const reservedArrowSize = pageMode && controls.arrows && arrowConfig?.reserveSpace ? arrowSize : 0;
  if (![widthOption, heightOption].every((value) => value === "full" || value === "auto" || value === "firstChild" || Number.isFinite(value) && value > 0) ||
      (!autoSize && ![width, height].every((value) => Number.isFinite(value) && value > 0))) {
    throw new Error('MorphScroll requires positive pixel sizes; size may be "auto", and objects.size may use "full", "auto", or "firstChild".');
  }
  if (![gapX, gapY].every(Number.isFinite) ||
      ![initialX, initialY].every((value) => value === "end" || typeof value === "number" && Number.isFinite(value))) {
    throw new Error('MorphScroll gap requires finite pixels; initialPosition accepts finite pixels or "end".');
  }
  if (lines !== undefined && (!Number.isInteger(lines) || lines < 1) ||
      (objectOrder !== "row" && objectOrder !== "column") ||
      !["start", "center", "end"].includes(objectAlign)) {
    throw new Error("MorphScroll objects.lines must be a positive integer; order and align must be valid values.");
  }
  if (flowLayout && (lines !== undefined && lines > 1 || objects?.order !== undefined || objects?.align !== undefined)) {
    throw new Error("MorphScroll multi-line order and alignment currently require numeric objects.size on both axes.");
  }
  if (![marginTop, marginRight, marginBottom, marginLeft].every(Number.isFinite) ||
      (Array.isArray(wrapper?.margin) && wrapper.margin.length !== 2 && wrapper.margin.length !== 4) ||
      (wrapper?.minSize !== undefined &&
        Array.isArray(wrapper.minSize) && wrapper.minSize.length !== 2) ||
      (wrapper?.minSize !== undefined &&
        !(Array.isArray(wrapper.minSize) ? wrapper.minSize : [wrapper.minSize])
          .every((value) => value === "full" || typeof value === "number" && Number.isFinite(value) && value >= 0)) ||
      (Array.isArray(wrapper?.align) && wrapper.align.length !== 2) ||
      (wrapper?.align !== undefined &&
        !(Array.isArray(wrapper.align) ? wrapper.align : [wrapper.align])
          .every((value) => value === "start" || value === "center" || value === "end"))) {
    throw new Error("MorphScroll wrapper requires finite margins, non-negative minimum sizes, and valid alignment values.");
  }
  const items = liveItems ? [] : objectChildren(children);
  const cleared = new Set<string | number>();
  let activeIndices = items.map((_, index) => index);
  let activeRanks = new Map(activeIndices.map((index, rank) => [index, rank]));
  let activeLiveIds = liveItems?.get().map((item) => item.id) ?? [];
  let activeLiveRanks = new Map(activeLiveIds.map((id, rank) => [id, rank]));
  const activeCount = () => liveItems ? activeLiveIds.length : activeIndices.length;
  if (markerConfig && Array.isArray(markerConfig.element) && markerConfig.element.length !== items.length) {
    throw new Error("MorphScroll slider requires one marker per page.");
  }
  const markerLimit = markerConfig ? sliderWindowLimit(markerConfig.maxItems, items.length) : 0;
  const markerWindowed = markerLimit < items.length;
  const pageAlign = typeof pages === "object" ? pages.align ?? "start" : "start";
  let pageModel: PageModel | undefined;
  let pageFrame = 0;
  const calculatePages = (measuredWidth: number, measuredHeight: number, viewportWidth: number, viewportHeight: number) => {
    const viewportSize = direction === "x" ? viewportWidth : viewportHeight;
    if (!pageMode || !(viewportSize > 0)) return null;
    const spacing = direction === "x" ? gapX : gapY;
    if (viewportPages) {
      const content = items.length * viewportSize + Math.max(0, items.length - 1) * spacing;
      const base = createViewportPageModel({
        content,
        viewport: viewportSize,
        gap: spacing,
        end: Math.max(0, content - viewportSize),
      });
      return {
        model: marginBefore || marginAfter ? {
          ...base,
          pageAt: (position: number) => base.pageAt(position - marginBefore),
          targetAt: (page: number) => Math.min(
            Math.max(0, marginBefore + content + marginAfter - viewportSize),
            base.targetAt(page) + marginBefore,
          ),
        } : base,
        inset: [0, 0] as Vec2,
      };
    }
    const axisSize = direction === "x" ? measuredWidth : measuredHeight;
    if (!(axisSize > 0)) return null;
    const boxes = Array.from({ length: items.length }, (_, index) => {
      const start = index * (axisSize + spacing);
      return direction === "x"
        ? { left: start, right: start + axisSize, top: 0, bottom: measuredHeight }
        : { left: 0, right: measuredWidth, top: start, bottom: start + axisSize };
    });
    const content = items.length * axisSize + Math.max(0, items.length - 1) * spacing;
    return createObjectPageLayout({
      boxes,
      axis: direction === "x" ? 0 : 1,
      viewport: viewportSize,
      content,
      before: marginBefore,
      after: marginAfter,
      align: pageAlign,
    });
  };
  const uniformLayout = (count: number, viewportWidth: number, viewportHeight: number) => {
    const crossSize = direction === "x" ? objectHeight : objectWidth;
    const crossGap = direction === "x" ? gapY : gapX;
    const crossRoom = direction === "x"
      ? viewportHeight - marginTop - marginBottom
      : viewportWidth - marginLeft - marginRight;
    const capacity = crossSize > 0
      ? Math.max(1, Math.floor((crossRoom + crossGap) / (crossSize + crossGap))) : 1;
    const across = direction === "hybrid" ? objectOrder === "row" ? Math.max(1, Math.min(count, lines ?? 1)) : Math.max(1, Math.ceil(count / (lines ?? 1)))
      : Math.min(Math.max(1, count), capacity, lines ?? capacity);
    const along = direction === "hybrid" && objectOrder === "column" ? Math.max(1, Math.min(count, lines ?? 1))
      : Math.max(1, Math.ceil(count / across));
    const placed = placeUniformObjects({
      total: count,
      direction,
      order: objectOrder,
      align: objectAlign,
      perDirection: [across, along],
      size: [objectWidth, objectHeight],
      gap: [gapY, gapX],
    });
    return {
      boxes: placed,
      across,
      along,
      width: count ? (direction === "x" ? along : across) * (objectWidth + gapX) - gapX : 0,
      height: count ? (direction === "x" ? across : along) * (objectHeight + gapY) - gapY : 0,
    };
  };
  let uniform = flowLayout
    ? { boxes: [] as ReturnType<typeof placeUniformObjects>, across: 1, along: 1, width: 0, height: 0 }
    : uniformLayout(activeCount(), width, height);
  let boxes = uniform.boxes;
  const reflowUniform = (count: number, viewportWidth: number, viewportHeight: number) => {
    if (flowLayout) return;
    uniform = uniformLayout(count, viewportWidth, viewportHeight);
    boxes = uniform.boxes;
  };
  const contentWidth = direction === "x"
    ? flowLayout ? "max-content" : `${uniform.width}px`
    : fullWidth ? "100%" : firstWidth ? "max-content" : `${uniform.width}px`;
  const contentHeight = direction === "y"
    ? flowLayout ? "max-content" : `${uniform.height}px`
    : fullHeight ? "100%" : firstHeight ? "max-content" : `${uniform.height}px`;
  const resolvedWidth = fullWidth && direction === "y" && marginLeft + marginRight
    ? `calc(100% - ${marginLeft + marginRight}px)` : contentWidth;
  const resolvedHeight = fullHeight && direction === "x" && marginTop + marginBottom
    ? `calc(100% - ${marginTop + marginBottom}px)` : contentHeight;
  const minimum = wrapper?.minSize;
  const minX = Array.isArray(minimum) ? minimum[0] : direction === "x" ? minimum : undefined;
  const minY = Array.isArray(minimum) ? minimum[1] : direction === "y" ? minimum : undefined;
  const minCss = (value: WrapperSize | undefined, totalMargin: number) => value === undefined
    ? undefined : value === "full" ? `calc(100% - ${totalMargin}px)` : `${value}px`;
  const wrapperBaseStyle = {
    margin: wrapper?.margin === undefined ? undefined : `${marginTop}px ${marginRight}px ${marginBottom}px ${marginLeft}px`,
    minWidth: minCss(minX, marginLeft + marginRight) ?? (!wrapper && direction === "x" ? "100%" : undefined),
    minHeight: minCss(minY, marginTop + marginBottom) ?? (!wrapper && direction === "y" ? "100%" : undefined),
    marginLeft: fromRight && direction === "y" && !wrapper?.align ? "auto" : undefined,
    flexShrink: wrapper?.align ? 0 : undefined,
  };
  const safeAlign = (value: Align) => value === "start" ? "flex-start" : value === "center" ? "safe center" : "safe flex-end";
  const renderMode = typeof render === "string" ? render : render?.mode;
  const asList = Boolean(renderMode && mode === "scroll");
  const windowed = typeof render === "object" ? render : render ? { rootMargin: 0 } : undefined;
  const variableWindow = Boolean(windowed && !pageMode && (direction === "x" ? autoWidth : autoHeight));
  let variableLayout = variableWindow ? new VariableAxisLayout(activeCount(), 50, direction === "x" ? gapX : gapY) : undefined;
  const rootMargin = windowed?.rootMargin ?? 0;
  const deferLoadOnScroll = Boolean(windowed && "deferLoadOnScroll" in windowed && windowed.deferLoadOnScroll);
  const loadingFallback = fallback && typeof fallback === "object" && !Array.isArray(fallback) &&
    ("loading" in fallback || "empty" in fallback) ? fallback.loading : fallback as Renderable;
  const emptyFallback = fallback && typeof fallback === "object" && !Array.isArray(fallback) &&
    ("loading" in fallback || "empty" in fallback) ? fallback.empty ?? fallback.loading : fallback as Renderable;
  const windowPosition = (position: number) => position - marginBefore;
  if (!Number.isFinite(rootMargin) || rootMargin < 0) {
    throw new Error("MorphScroll render.rootMargin must be a non-negative pixel value.");
  }
  const step = direction === "x" ? objectWidth + gapX : objectHeight + gapY;
  if (windowed && measured) {
    throw new Error('MorphScroll windowed rendering with objects.size "firstChild" is not available yet.');
  }
  if (windowed && flowLayout && !variableWindow) {
    throw new Error('MorphScroll windowed rendering requires a numeric objects.size along the scroll axis.');
  }
  if (windowed && !variableWindow && step <= 0) {
    throw new Error("MorphScroll windowed rendering requires a positive object step.");
  }
  let indexedList: readonly Item[] | undefined;
  let indexes = new Map<string | number, number>();
  const loaded = new Set<string | number>();
  const loadedContent = new Set<string | number>();
  let scrolling = false;
  const measuredSizes = new Map<string | number, number>();
  const rebuildVariableLayout = () => {
    if (!variableLayout) return;
    variableLayout = new VariableAxisLayout(activeCount(), 50, direction === "x" ? gapX : gapY);
    const ids = liveItems ? activeLiveIds : activeIndices;
    ids.forEach((id, rank) => {
      const size = measuredSizes.get(id);
      if (size !== undefined) variableLayout?.setSize(rank, size);
    });
  };
  const emptyObservers = new Map<string | number, MutationObserver>();
  const emptyChecks = new Map<string | number, () => void>();
  const emptyTimers = new Set<ReturnType<typeof setTimeout>>();
  let viewport: HTMLDivElement | null = null;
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
      if (renderMode === "lazy") {
        for (const id of loaded) if (!next.has(id)) loaded.delete(id);
      }
      for (const id of cleared) if (!next.has(id)) cleared.delete(id);
      activeLiveIds = list.map((item) => item.id).filter((id) => !cleared.has(id));
      activeLiveRanks = new Map(activeLiveIds.map((id, rank) => [id, rank]));
      for (const id of loadedContent) if (!next.has(id)) loadedContent.delete(id);
      if (variableLayout) {
        for (const id of measuredSizes.keys()) if (!next.has(id)) measuredSizes.delete(id);
        rebuildVariableLayout();
      }
      indexedList = list;
      indexes = next;
    }
    return list;
  };
  const visibleAt = (position: number, viewportSize: number): (string | number)[] => {
    if (!windowed && !liveItems && emptyMode !== "clear") return [];
    const list = liveItems ? liveList() : undefined;
    const count = list ? activeLiveIds.length : activeIndices.length;
    let indices: number[];
    if (windowed && direction === "hybrid") {
      const x = (viewport ? reverseX ? Math.max(0, viewport.scrollWidth - viewport.clientWidth) - viewport.scrollLeft : viewport.scrollLeft : initialX === "end" ? 0 : initialX)
        - (reverseX ? marginRight : marginLeft);
      const extentX = viewport?.clientWidth || width;
      indices = [];
      uniform.boxes.forEach((box, index) => {
        if (box.right > x - rootMargin && box.left < x + extentX + rootMargin &&
            box.bottom > position - rootMargin && box.top < position + viewportSize + rootMargin) indices.push(index);
      });
    } else if (windowed && !variableLayout && !flowLayout) {
      const firstBand = Math.max(0, Math.floor((position - rootMargin) / step));
      const lastBand = Math.min(uniform.along, Math.ceil((position + viewportSize + rootMargin) / step));
      indices = [];
      for (let band = firstBand; band < lastBand; band++) {
        for (let slot = 0; slot < uniform.across; slot++) {
          const index = (direction === "y" && objectOrder === "row") || (direction === "x" && objectOrder === "column")
            ? band * uniform.across + slot : slot * uniform.along + band;
          if (index < count) indices.push(index);
        }
      }
      indices.sort((a, b) => a - b);
    } else {
      const [first, end] = variableLayout
        ? variableLayout.range(position, viewportSize, rootMargin)
        : [0, count];
      indices = Array.from({ length: Math.max(0, end - first) }, (_, offset) => first + offset);
    }
    const visible = indices.map((index) => list ? activeLiveIds[index]! : activeIndices[index]!);
    if (renderMode !== "lazy") return visible;
    if (!deferLoadOnScroll || !scrolling) visible.forEach((id) => loaded.add(id));
    return list ? activeLiveIds.filter((id) => loaded.has(id))
      : activeIndices.filter((index) => loaded.has(index));
  };
  let settleDeferred = () => {};
  let clearEmptyObject = (_id: string | number) => {};
  let clearFrame = 0;
  const pointerOverscroll = { x: 0, y: 0 };
  const touchActionAt = (maxX: number, maxY: number) => {
    if (!(controls.drag || wheelEnabled)) return "auto";
    const ownsX = direction !== "y" && maxX > 0;
    const ownsY = direction !== "x" && maxY > 0;
    return [!ownsX && "pan-x", !ownsY && "pan-y", "pinch-zoom"].filter(Boolean).join(" ");
  };

  const local = store({
    state: {
      left: initialX === "end" ? 0 : initialX,
      top: initialY === "end" ? 0 : initialY,
      maxX: 0,
      maxY: 0,
      touchAction: touchActionAt(0, 0),
      metrics: { firstWidth: 0, firstHeight: 0, viewportWidth: 0, viewportHeight: 0 } as Metrics,
      barMetrics: { position: 0, max: 0, viewport: 0 } as BarMetrics,
      edges: { before: false, after: false, xBefore: false, xAfter: false, yBefore: false, yAfter: false },
      layoutVersion: 0,
      insets: [0, 0] as Vec2,
      activePage: 0,
      markerWindowStart: 0,
      markerPages: markerConfig ? sliderWindowPages(0, items.length, markerLimit, false) : [] as number[],
      visible: visibleAt(windowPosition(initialAxis === "end" ? 0 : initialAxis), direction === "x" ? width : height) as readonly (string | number)[],
      deferVersion: 0,
    },
    refs: {
      heldWheelKeys: new Set<string>(),
      lastWheelHandledAt: -Infinity,
      pointerRuntime: null as PointerRuntime | null,
      pointerTasks: createTasks(),
      pointerScheduler: createSchedulerRAF(),
      pointerScrollState: { targetScrollX: 0, targetScrollY: 0, animating: false,
        animationFrameId: null as number | null, wheelMode: null, lastWheelAt: 0 },
      clickedObject: null as "wrapp" | "thumb" | "slider" | null,
      isDragging: false,
      overscroll: pointerOverscroll,
    },
    acts: ({ get, set }) => {
      clearEmptyObject = (id) => {
        if (cleared.has(id)) return;
        cleared.add(id);
        if (liveItems) {
          activeLiveIds = activeLiveIds.filter((value) => value !== id);
          activeLiveRanks = new Map(activeLiveIds.map((value, rank) => [value, rank]));
        } else {
          activeIndices = activeIndices.filter((value) => value !== id);
          activeRanks = new Map(activeIndices.map((value, rank) => [value, rank]));
        }
        const metrics = get("metrics");
        reflowUniform(activeCount(), metrics.viewportWidth || width, metrics.viewportHeight || height);
        rebuildVariableLayout();
        set({ layoutVersion: get("layoutVersion") + 1 });
        if (viewport) {
          updatePosition(viewport, get("visible"), reportPosition);
          if (typeof requestAnimationFrame === "function") {
            cancelAnimationFrame(clearFrame);
            clearFrame = requestAnimationFrame(() => {
              if (viewport) updatePosition(viewport, get("visible"), reportPosition);
            });
          }
        } else set({ visible: visibleAt(0, direction === "x" ? width : height) });
      };
      settleDeferred = () => {
        if (!viewport) return;
        updatePosition(viewport, get("visible"), reportPosition);
        set({ deferVersion: get("deferVersion") + 1 });
      };
      const activePagePatch = (active: number) => {
        const previous = get("activePage");
        if (active === previous) return {};
        if (markerConfig && markerWindowed) {
          const start = shiftSliderWindow({
            active, previous, start: get("markerWindowStart"), total: items.length,
            limit: markerLimit, loop: false,
          });
          return { activePage: active, markerWindowStart: start,
            markerPages: sliderWindowPages(start, items.length, markerLimit, false) };
        }
        return { activePage: active };
      };
      const reportPosition = (position: { left: number; top: number; maxX: number; maxY: number; visible: readonly (string | number)[] }) => {
        const barMetrics = thumbConfig
          ? { position: direction === "x" ? position.left : position.top,
              max: direction === "x" ? position.maxX : position.maxY,
              viewport: direction === "x" ? viewport?.clientWidth ?? 0 : viewport?.clientHeight ?? 0 }
          : undefined;
        const previousBar = get("barMetrics");
        const nextBar = barMetrics && (barMetrics.position !== previousBar.position ||
          barMetrics.max !== previousBar.max || barMetrics.viewport !== previousBar.viewport)
          ? { barMetrics } : {};
        const edgeState = edge ? {
          before: (direction === "x" ? position.left : position.top) > 0.5,
          after: (direction === "x" ? position.left : position.top) <
            (direction === "x" ? position.maxX : position.maxY) - 0.5,
          xBefore: position.left > 0.5, xAfter: position.left < position.maxX - 0.5,
          yBefore: position.top > 0.5, yAfter: position.top < position.maxY - 0.5,
        } : undefined;
        const previousEdges = get("edges");
        const nextEdges = edgeState && (
          edgeState.before !== previousEdges.before || edgeState.after !== previousEdges.after ||
          edgeState.xBefore !== previousEdges.xBefore || edgeState.xAfter !== previousEdges.xAfter ||
          edgeState.yBefore !== previousEdges.yBefore || edgeState.yAfter !== previousEdges.yAfter
        ) ? { edges: edgeState } : {};
        const page = pageModel ? activePagePatch(pageModel.pageAt(direction === "x" ? position.left : position.top)) : {};
        set({ ...position, touchAction: touchActionAt(position.maxX, position.maxY),
          ...nextBar, ...nextEdges, ...page });
      };
      const recalculate = (measuredWidth: number, measuredHeight: number, viewportWidth: number, viewportHeight: number) => {
        const layout = calculatePages(measuredWidth, measuredHeight, viewportWidth, viewportHeight);
        if (!layout) return;
        const current = viewport ? axisPosition(viewport) : 0;
        const active = navigatedPage ?? pageModel?.pageAt(current) ??
          (initialAxis === "end" || stickAxis ? Math.max(0, layout.model.count - 1) : layout.model.pageAt(initialAxis));
        pageModel = layout.model;
        navigatedPage = active;
        set({ insets: layout.inset, ...activePagePatch(active) });
        if (typeof requestAnimationFrame === "function") {
          cancelAnimationFrame(pageFrame);
          pageFrame = requestAnimationFrame(() => {
            pageFrame = requestAnimationFrame(() => {
              if (!viewport || !pageModel) return;
              const target = pageModel.targetAt(active);
              setAxisPosition(viewport, target);
              updatePosition(viewport, get("visible"), reportPosition);
            });
          });
        }
      };
      return {
        report: reportPosition,
        reconcileItems() {
          if (!liveItems) return;
          liveList();
          if (!flowLayout) {
            const metrics = get("metrics");
            reflowUniform(activeCount(), metrics.viewportWidth || width, metrics.viewportHeight || height);
          }
          set({ layoutVersion: get("layoutVersion") + 1 });
          if (viewport) set({ visible: visibleAt(windowPosition(axisPosition(viewport)), direction === "x" ? viewport.clientWidth : viewport.clientHeight) });
        },
        measureVariable(id: string | number, size: number) {
          if (liveItems) liveList();
          const index = emptyMode === "clear" ? liveItems ? activeLiveRanks.get(id) : activeRanks.get(Number(id))
            : liveItems ? indexes.get(id) : Number(id);
          if (index === undefined) return;
          const previousSize = variableLayout?.getSize(index) ?? 0;
          const previousEnd = (variableLayout?.offset(index) ?? 0) + previousSize;
          if (!variableLayout?.setSize(index, size)) return;
          measuredSizes.set(id, size);
          if (viewport && marginBefore + previousEnd <= axisPosition(viewport)) {
            pendingAnchor += size - previousSize;
          }
          set({ layoutVersion: get("layoutVersion") + 1 });
          if (!viewport) return;
          const current = viewport;
          const position = axisPosition(current);
          const extent = direction === "x" ? current.clientWidth : current.clientHeight;
          set({ visible: visibleAt(windowPosition(position), extent) });
          if (typeof requestAnimationFrame === "function") {
            cancelAnimationFrame(variableFrame);
            variableFrame = requestAnimationFrame(() => {
              if (viewport !== current) return;
              if (pendingAnchor) {
                setAxisPosition(current, axisPosition(current) + pendingAnchor);
                pendingAnchor = 0;
              }
              if (reverseX && axisMax(current) !== knownMax) reconcileEnd(current);
              updatePosition(current, get("visible"), reportPosition);
            });
          }
        },
        measure(width: number, height: number) {
          const metrics = get("metrics");
          if (width !== metrics.firstWidth || height !== metrics.firstHeight) {
            set({ metrics: { ...metrics, firstWidth: width, firstHeight: height } });
            recalculate(width, height, metrics.viewportWidth, metrics.viewportHeight);
          }
        },
        resizeViewport(width: number, height: number) {
          const metrics = get("metrics");
          if (width === metrics.viewportWidth && height === metrics.viewportHeight) return;
          if (!flowLayout) reflowUniform(activeCount(), width, height);
          set({ metrics: { ...metrics, viewportWidth: width, viewportHeight: height } });
          if (!flowLayout) set({ layoutVersion: get("layoutVersion") + 1 });
          if (!flowLayout && viewport) set({ visible: visibleAt(windowPosition(axisPosition(viewport)), direction === "x" ? width : height) });
          recalculate(metrics.firstWidth, metrics.firstHeight, width, height);
        },
      };
    },
    mount({ refs, onCleanup }) {
      onCleanup(() => {
        refs.pointerRuntime.current?.destroy();
        refs.pointerScheduler.current.cancel();
        refs.pointerTasks.current.clear();
      });
    },
  });
  let observer: ResizeObserver | undefined;
  let wrapperObserver: ResizeObserver | undefined;
  let firstObserver: ResizeObserver | undefined;
  let unsubscribeItems: (() => void) | undefined;
  let removeClickGuard: (() => void) | undefined;
  let clearClickGuard: ReturnType<typeof setTimeout> | undefined;
  let suppressClick = false;
  let drag: { pointerId: number; x: number; y: number; left: number; top: number; moved: boolean } | undefined;
  let thumbController: AbortController | undefined;
  let sliderController: AbortController | undefined;
  let visibilityFrame = 0;
  let variableFrame = 0;
  let pendingAnchor = 0;
  const variableObservers = new Map<string | number, ResizeObserver>();
  let scrollIdleTimer: ReturnType<typeof setTimeout> | undefined;
  let barHideTimer: ReturnType<typeof setTimeout> | undefined;
  let barLeaveTimer: ReturnType<typeof setTimeout> | undefined;
  let barElement: HTMLDivElement | null = null;
  let barHovered = false;
  let thumbHeld = false;
  let navigatedPage: number | null = null;
  let pendingNavigateReason: string | null = null;
  let lastRenderedKeys: string[] | undefined;
  let attachedHandle = false;
  let commandFrame = 0;
  let focusFrame = 0;
  let knownMax = 0;
  let knownMaxX = 0;
  let knownMaxY = 0;
  let lastLogicalX = initialX === "end" ? 0 : initialX;
  let followingEnd = stickAxis;
  let followingEndX = stickX;
  let followingEndY = stickY;
  let pendingInitialEnd = initialAxis === "end" && !stickAxis;
  let pendingInitialEndX = initialX === "end" && !stickX;
  let pendingInitialEndY = initialY === "end" && !stickY;

  const xMax = (element: HTMLDivElement) => Math.max(0, element.scrollWidth - element.clientWidth);
  const readX = (element: HTMLDivElement) => reverseX ? xMax(element) - element.scrollLeft : element.scrollLeft;
  const writeX = (element: HTMLDivElement, value: number) => {
    element.scrollLeft = reverseX ? xMax(element) - value : value;
    if (reverseX && element === viewport && xMax(element) > 0) lastLogicalX = readX(element);
  };
  const axisPosition = (element: HTMLDivElement) => direction === "x" ? readX(element) : element.scrollTop;
  const axisMax = (element: HTMLDivElement) => Math.max(0, direction === "x"
    ? element.scrollWidth - element.clientWidth : element.scrollHeight - element.clientHeight);
  const setAxisPosition = (element: HTMLDivElement, value: number) => {
    if (direction === "x") writeX(element, value);
    else element.scrollTop = value;
  };
  const reconcileEnd = (element: HTMLDivElement) => {
    if (direction === "hybrid") {
      const maxX = xMax(element);
      const maxY = Math.max(0, element.scrollHeight - element.clientHeight);
      if (reverseX && maxX !== knownMaxX) writeX(element, lastLogicalX);
      if (followingEndX || pendingInitialEndX && maxX > 0) {
        writeX(element, maxX);
        pendingInitialEndX = false;
      }
      if (followingEndY || pendingInitialEndY && maxY > 0) {
        element.scrollTop = maxY;
        pendingInitialEndY = false;
      }
      knownMaxX = maxX;
      knownMaxY = maxY;
      if (reverseX) lastLogicalX = readX(element);
      return;
    }
    const max = reverseX ? xMax(element) : axisMax(element);
    if (reverseX && max !== knownMax) writeX(element, lastLogicalX);
    if (followingEnd || pendingInitialEnd && max > 0) {
      setAxisPosition(element, max);
      pendingInitialEnd = false;
      if (!stickAxis && !reverseX) {
        wrapperObserver?.disconnect();
        wrapperObserver = undefined;
      }
    }
    knownMax = max;
    if (reverseX) lastLogicalX = readX(element);
  };

  const writeHandle = (value: MorphScrollHandle | null) => {
    if (typeof handleRef === "function") handleRef(value);
    else if (handleRef) handleRef.current = value;
  };

  const showBar = () => {
    if (!barConfig?.showOnHover || !barElement) return;
    if (barHideTimer !== undefined) clearTimeout(barHideTimer);
    if (barLeaveTimer !== undefined) clearTimeout(barLeaveTimer);
    barElement.style.setProperty("--ms-bar-visibility", "1");
    barElement.classList.remove("ms-leave");
    barElement.classList.add("ms-hover");
  };
  const hideBar = () => {
    if (!barConfig?.showOnHover || !barElement || barHovered || thumbHeld || scrolling) return;
    barElement.style.setProperty("--ms-bar-visibility", "0");
    barElement.classList.remove("ms-hover");
    barElement.classList.add("ms-leave");
    if (barLeaveTimer !== undefined) clearTimeout(barLeaveTimer);
    const element = barElement;
    barLeaveTimer = setTimeout(() => { element.classList.remove("ms-leave"); barLeaveTimer = undefined; }, 200);
  };
  const scheduleBarHide = () => {
    if (!barConfig?.showOnHover) return;
    if (barHideTimer !== undefined) clearTimeout(barHideTimer);
    barHideTimer = setTimeout(() => { barHideTimer = undefined; hideBar(); }, 1000);
  };

  const reportScrolling = () => {
    if (!onScrollingChange && !onNavigate && !barConfig?.showOnHover && !deferLoadOnScroll) return;
    showBar();
    if (!scrolling) {
      scrolling = true;
      onScrollingChange?.(true);
    }
    if (scrollIdleTimer !== undefined) clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(() => {
      scrollIdleTimer = undefined;
      if (drag) {
        reportScrolling();
        return;
      }
      scrolling = false;
      if (deferLoadOnScroll) settleDeferred();
      onScrollingChange?.(false);
      scheduleBarHide();
      if (pageMode && pageModel && viewport) {
        const landed = pageModel.pageAt(axisPosition(viewport));
        if (navigatedPage !== null && landed !== navigatedPage) {
          onNavigate?.({ reason: pendingNavigateReason ?? "scroll", axis: direction === "hybrid" ? "y" : direction, from: navigatedPage, to: landed });
        }
        navigatedPage = landed;
      }
      pendingNavigateReason = null;
    }, 120);
  };

  const reportVisibility = (element: HTMLDivElement) => {
    const viewportRect = element.getBoundingClientRect();
    if (direction === "hybrid") {
      const ratio = (start: number, end: number, viewStart: number, viewEnd: number) =>
        end <= start ? 0 : Math.max(0, Math.min(1, (Math.min(end, viewEnd) - Math.max(start, viewStart)) / (end - start)));
      for (const box of element.querySelectorAll<HTMLElement>(".ms-object-box")) {
        const rect = box.getBoundingClientRect();
        const visible = Math.round(Math.min(
          ratio(rect.left, rect.right, viewportRect.left, viewportRect.right),
          ratio(rect.top, rect.bottom, viewportRect.top, viewportRect.bottom),
        ) * 1000) / 1000;
        box.style.setProperty("--ms-content-visibility", String(visible));
        box.classList.toggle("ms-outside-left", rect.left < viewportRect.left - 1);
        box.classList.toggle("ms-outside-right", rect.right > viewportRect.right + 1);
        box.classList.toggle("ms-outside-top", rect.top < viewportRect.top - 1);
        box.classList.toggle("ms-outside-bottom", rect.bottom > viewportRect.bottom + 1);
      }
      return;
    }
    const viewportStart = direction === "x" ? viewportRect.left : viewportRect.top;
    const viewportEnd = direction === "x" ? viewportRect.right : viewportRect.bottom;
    for (const box of element.querySelectorAll<HTMLElement>(".ms-object-box")) {
      const rect = box.getBoundingClientRect();
      const start = direction === "x" ? rect.left : rect.top;
      const end = direction === "x" ? rect.right : rect.bottom;
      const extent = Math.min(end - start, viewportEnd - viewportStart);
      const visible = extent > 0 ? Math.max(0, Math.min(1, (Math.min(end, viewportEnd) - Math.max(start, viewportStart)) / extent)) : 0;
      box.style.setProperty("--ms-content-visibility", String(visible));
      box.classList.toggle(direction === "x" ? "ms-outside-left" : "ms-outside-top", end <= viewportStart);
      box.classList.toggle(direction === "x" ? "ms-outside-right" : "ms-outside-bottom", start >= viewportEnd);
    }
  };

  const updatePosition = (
    element: HTMLDivElement,
    previousVisible: readonly (string | number)[],
    set: (next: { left: number; top: number; maxX: number; maxY: number; visible: readonly (string | number)[] }) => void,
  ) => {
    const nextVisible = visibleAt(
      windowPosition(axisPosition(element)),
      direction === "x" ? element.clientWidth || width : element.clientHeight || height,
    );
    const visible = nextVisible.length === previousVisible.length &&
      nextVisible.every((index, offset) => index === previousVisible[offset])
      ? previousVisible
      : nextVisible;
    if (deferLoadOnScroll && renderMode === "virtual") {
      const current = new Set(visible);
      for (const id of loadedContent) if (!current.has(id)) loadedContent.delete(id);
    }
    const position = {
      left: readX(element),
      top: element.scrollTop,
      maxX: Math.max(0, element.scrollWidth - element.clientWidth),
      maxY: Math.max(0, element.scrollHeight - element.clientHeight),
      visible,
    };
    set(position);
    if (reverseX) lastLogicalX = position.left;
    if (onRenderedKeysChange) {
      const keys = liveItems
        ? position.visible.map(String)
        : (windowed || emptyMode === "clear" ? position.visible : items.map((_, index) => index)).map((value) => {
            const item = items[Number(value)];
            return item && "key" in item && item.key !== undefined ? String(item.key) : String(value);
          });
      if (!lastRenderedKeys || keys.length !== lastRenderedKeys.length || keys.some((key, index) => key !== lastRenderedKeys![index])) {
        lastRenderedKeys = keys;
        onRenderedKeysChange(keys);
      }
    }
    if (trackVisibility) {
      reportVisibility(element);
      if (typeof requestAnimationFrame === "function") {
        cancelAnimationFrame(visibilityFrame);
        visibilityFrame = requestAnimationFrame(() => reportVisibility(element));
      }
    }
    onScrollPosition?.(position.left, position.top, {
      x: position.maxX,
      y: position.maxY,
    }, pointerOverscroll);
  };

  onCleanup(() => {
    observer?.disconnect();
    wrapperObserver?.disconnect();
    firstObserver?.disconnect();
    unsubscribeItems?.();
    removeClickGuard?.();
    thumbController?.abort();
    sliderController?.abort();
    for (const watched of variableObservers.values()) watched.disconnect();
    variableObservers.clear();
    for (const watched of emptyObservers.values()) watched.disconnect();
    emptyObservers.clear();
    emptyChecks.clear();
    for (const timer of emptyTimers) clearTimeout(timer);
    if (scrollIdleTimer !== undefined) clearTimeout(scrollIdleTimer);
    if (barHideTimer !== undefined) clearTimeout(barHideTimer);
    if (barLeaveTimer !== undefined) clearTimeout(barLeaveTimer);
    if (clearClickGuard !== undefined) clearTimeout(clearClickGuard);
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(pageFrame);
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(visibilityFrame);
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(clearFrame);
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(variableFrame);
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(commandFrame);
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(focusFrame);
    if (attachedHandle) writeHandle(null);
  });

  const goToPage = (page: number, reason: string) => {
    if (!viewport || !pageModel?.count) return;
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(pageFrame);
    const current = axisPosition(viewport);
    const target = pageModel.targetAt(page, current);
    const from = navigatedPage ?? pageModel.pageAt(current);
    const to = pageModel.pageAt(target);
    navigatedPage = to;
    pendingNavigateReason = null;
    if (from !== to) onNavigate?.({ reason, axis: direction === "hybrid" ? "y" : direction, from, to });
    if (direction === "x") viewport.scrollTo({ left: reverseX ? xMax(viewport) - target : target, behavior: "smooth" });
    else viewport.scrollTo({ top: target, behavior: "smooth" });
  };
  const stepPage = (delta: -1 | 1, reason: string) => {
    if (!viewport || !pageModel?.count) return;
    const current = axisPosition(viewport);
    goToPage(pageModel.next(navigatedPage ?? pageModel.pageAt(current), delta), reason);
  };
  const moveTo = (left: number, top: number, duration?: number) => {
    const element = viewport;
    if (!element) return;
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(commandFrame);
    if (duration === undefined) {
      element.scrollTo({ left: reverseX ? xMax(element) - left : left, top, behavior: "smooth" });
      if (reverseX) lastLogicalX = left;
      return;
    }
    if (!Number.isFinite(duration) || duration <= 0) {
      element.scrollTo({ left: reverseX ? xMax(element) - left : left, top, behavior: "instant" });
      if (reverseX) lastLogicalX = readX(element);
      return;
    }
    const startX = readX(element);
    const startY = element.scrollTop;
    const start = performance.now();
    const tick = (now: number) => {
      if (viewport !== element) return;
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      const nextX = startX + (left - startX) * eased;
      element.scrollTo({ left: reverseX ? xMax(element) - nextX : nextX, top: startY + (top - startY) * eased, behavior: "instant" });
      if (progress < 1) commandFrame = requestAnimationFrame(tick);
    };
    commandFrame = requestAnimationFrame(tick);
  };
  const resolveTarget = (value: null | number | "end", axis: "x" | "y") => {
    if (!viewport) return 0;
    if (value === null) return axis === "x" ? readX(viewport) : viewport.scrollTop;
    if (value === "end") return axis === "x"
      ? Math.max(0, viewport.scrollWidth - viewport.clientWidth)
      : Math.max(0, viewport.scrollHeight - viewport.clientHeight);
    return value;
  };
  const gridNeighbour = (current: number, side: "left" | "right" | "top" | "bottom") => {
    const from = uniform.boxes[current];
    if (!from) return -1;
    const horizontal = side === "left" || side === "right";
    const forward = side === "right" || side === "bottom" ? 1 : -1;
    const x = (box: typeof from) => fromRight ? -box.left - objectWidth / 2 : box.left + objectWidth / 2;
    const y = (box: typeof from) => box.top + objectHeight / 2;
    let inLine = { index: -1, distance: Infinity };
    let closest = { index: -1, score: Infinity };
    uniform.boxes.forEach((box, index) => {
      if (index === current) return;
      const distance = (horizontal ? x(box) - x(from) : y(box) - y(from)) * forward;
      if (distance <= 0) return;
      const cross = Math.abs(horizontal ? y(box) - y(from) : x(box) - x(from));
      const overlap = horizontal
        ? box.top < from.bottom && box.bottom > from.top
        : box.left < from.right && box.right > from.left;
      if (overlap && distance < inLine.distance) inLine = { index, distance };
      const score = distance + cross * 2;
      if (score < closest.score) closest = { index, score };
    });
    return inLine.index >= 0 ? inLine.index : closest.index;
  };
  const handle: MorphScrollHandle = {
    scrollTo(target, options) {
      if (!viewport) return;
      const [x, y] = Array.isArray(target) ? target : direction === "x" ? [target, null] : [null, target];
      moveTo(resolveTarget(x, "x"), resolveTarget(y, "y"), options?.duration);
    },
    scrollToObject(target, options) {
      if (!viewport) return;
      let index = typeof target === "number" ? target - 1 : -1;
      if (typeof target === "string") {
        if (liveItems) {
          liveList();
          index = emptyMode === "clear" ? activeLiveRanks.get(target) ?? -1 : indexes.get(target) ?? -1;
        } else {
          index = items.findIndex((item) => "key" in item && item.key === target);
        }
        if (index < 0 && !liveItems) {
          index = items.findIndex((item) => "props" in item && item.props?.["ms-group"] === target);
        }
        if (emptyMode === "clear" && !liveItems) index = activeRanks.get(index) ?? -1;
      }
      const count = emptyMode === "clear" ? activeCount() : liveItems ? liveList().length : activeIndices.length;
      if (index < 0 || index >= count) return;
      if (options?.reason) pendingNavigateReason = options.reason;
      if (direction === "hybrid") {
        const box = uniform.boxes[index];
        if (!box) return;
        const align = options?.align ?? "start";
        const offset = (space: number, length: number) => align === "center" ? (space - length) / 2 : align === "end" ? space - length : 0;
        moveTo((reverseX ? marginRight : marginLeft) + box.left - offset(viewport.clientWidth, objectWidth),
          marginTop + box.top - offset(viewport.clientHeight, objectHeight), options?.duration);
        return;
      }
      const currentPosition = axisPosition(viewport);
      const extent = direction === "x" ? viewport.clientWidth : viewport.clientHeight;
      const box = viewport.querySelector<HTMLElement>(`.ms-object-box[ms-child="${index + 1}"]`);
      const start = pageModel && objectPages && options?.align === undefined
        ? pageModel.targetAt(index, currentPosition)
        : variableLayout ? marginBefore + variableLayout.offset(index)
        : box ? direction === "x"
          ? reverseX
            ? viewport.getBoundingClientRect().right - box.getBoundingClientRect().right + currentPosition
            : box.getBoundingClientRect().left - viewport.getBoundingClientRect().left + currentPosition
          : box.getBoundingClientRect().top - viewport.getBoundingClientRect().top + currentPosition
        : marginBefore + (!flowLayout ? direction === "x" ? uniform.boxes[index]?.left ?? index * step : uniform.boxes[index]?.top ?? index * step : index * step);
      const length = variableLayout?.getSize(index) ?? (box ? direction === "x" ? box.offsetWidth : box.offsetHeight : direction === "x" ? objectWidth : objectHeight);
      const align = options?.align ?? "start";
      const targetPosition = pageModel && objectPages && options?.align === undefined ? start
        : start - (align === "center" ? (extent - length) / 2 : align === "end" ? extent - length : 0);
      moveTo(direction === "x" ? targetPosition : readX(viewport),
        direction === "y" ? targetPosition : viewport.scrollTop, options?.duration);
    },
    step(side, options) {
      if (!viewport || (direction === "x" ? side !== "left" && side !== "right" : direction === "y" ? side !== "top" && side !== "bottom" : false)) return;
      const delta = side === "bottom" || side === (reverseX ? "left" : "right") ? 1 : -1;
      if (pageModel) stepPage(delta, options?.reason ?? "arrows");
      else {
        const axis = direction === "x" || direction === "hybrid" && (side === "left" || side === "right") ? "x" : "y";
        const extent = axis === "x" ? viewport.clientWidth : viewport.clientHeight;
        if (extent <= 0) return;
        const amount = extent * delta;
        const current = axis === "x" ? readX(viewport) : viewport.scrollTop;
        const max = axis === "x" ? xMax(viewport) : Math.max(0, viewport.scrollHeight - viewport.clientHeight);
        const next = Math.max(0, Math.min(max, current + amount));
        const from = Math.round(current / extent);
        const to = Math.round(next / extent);
        if (from !== to) onNavigate?.({ reason: options?.reason ?? "arrows", axis, from, to });
        handle.pan(axis === "x" ? { x: amount } : { y: amount });
      }
    },
    pan(delta, options) {
      if (!viewport) return;
      if (options?.reason) pendingNavigateReason = options.reason;
      moveTo(readX(viewport) + (delta.x ?? 0), viewport.scrollTop + (delta.y ?? 0), options?.duration);
    },
    moveFocus(side, options) {
      if (!viewport) return;
      if (flowLayout && (direction === "x" ? side === "top" || side === "bottom" : side === "left" || side === "right")) return;
      const count = emptyMode === "clear" ? activeCount() : liveItems ? liveList().length : activeIndices.length;
      if (!count) return;
      const active = document.activeElement?.closest?.(".ms-object-box");
      const activeIndex = active && viewport.contains(active) ? Number(active.getAttribute("ms-child")) - 1 : -1;
      const position = windowPosition(axisPosition(viewport));
      const extent = direction === "x" ? viewport.clientWidth : viewport.clientHeight;
      const current = activeIndex >= 0 ? activeIndex : !flowLayout
        ? uniform.boxes.findIndex((box) => {
          const start = direction === "x" ? box.left : box.top;
          const end = direction === "x" ? box.right : box.bottom;
          return end > position && start < position + extent;
        })
        : variableLayout
        ? variableLayout.range(position, 1, 0)[0]
        : Math.max(0, Math.floor(position / Math.max(1, step)));
      const delta = side === "bottom" || side === (reverseX ? "left" : "right") ? 1 : -1;
      const next = !flowLayout && activeIndex >= 0 ? gridNeighbour(current, side)
        : Math.max(0, Math.min(count - 1, activeIndex < 0 ? current : current + delta));
      if (next < 0) return;
      if (direction === "hybrid" && uniform.boxes[next]) {
        const box = uniform.boxes[next]!;
        const x = readX(viewport);
        const y = viewport.scrollTop;
        moveTo(box.left < x ? box.left : box.right > x + viewport.clientWidth ? box.right - viewport.clientWidth : x,
          box.top < y ? box.top : box.bottom > y + viewport.clientHeight ? box.bottom - viewport.clientHeight : y,
          options?.duration ?? 0);
      } else
      if (!flowLayout && uniform.boxes[next]) {
        const box = uniform.boxes[next];
        const axis = axisPosition(viewport);
        const start = marginBefore + (direction === "x" ? box.left : box.top);
        const end = marginBefore + (direction === "x" ? box.right : box.bottom);
        const target = start < axis ? start : end > axis + extent ? end - extent : axis;
        if (target !== axis) moveTo(direction === "x" ? target : readX(viewport), direction === "y" ? target : viewport.scrollTop, options?.duration ?? 0);
      } else handle.scrollToObject(next + 1, { duration: options?.duration ?? 0, reason: options?.reason });
      if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(focusFrame);
      const element = viewport;
      const deadline = performance.now() + 1000;
      const focus = () => {
        if (viewport !== element) return;
        const box = element.querySelector<HTMLElement>(`.ms-object-box[ms-child="${next + 1}"]`);
        if (box) {
          box.tabIndex = -1;
          box.focus({ preventScroll: true });
        } else if (performance.now() < deadline) focusFrame = requestAnimationFrame(focus);
      };
      focusFrame = requestAnimationFrame(focus);
    },
  };
  const endDrag = (event: PointerEvent, runtime: PointerRuntime) => {
    if (!viewport || !drag || event.pointerId !== drag.pointerId) return;
    const finished = drag;
    drag = undefined;
    runtime.controller?.abort();
    runtime.controller = undefined;
    runtime.scrollWriter.flush();
    viewport.style.userSelect = "";
    viewport.style.cursor = controls?.drag ? "grab" : "";
    if (!finished.moved) return;
    suppressClick = true;
    if (clearClickGuard !== undefined) clearTimeout(clearClickGuard);
    clearClickGuard = setTimeout(() => { suppressClick = false; clearClickGuard = undefined; }, 0);
    viewport.style.scrollSnapType = pageMode ? `${direction} mandatory` : "";
    if (!pageModel?.count) return;
    const distance = direction === "x" ? event.clientX - finished.x : event.clientY - finished.y;
    const origin = direction === "x" ? finished.left : finished.top;
    const current = axisPosition(viewport);
    let target = pageModel.pageAt(current);
    if (Math.abs(distance) >= 24 && target === pageModel.pageAt(origin)) {
      const forward = reverseX ? distance > 0 : distance < 0;
      target = pageModel.next(target, forward ? 1 : -1);
    }
    pendingNavigateReason = "scroll";
    const destination = pageModel.targetAt(target, current);
    if (direction === "x") viewport.scrollTo({ left: reverseX ? xMax(viewport) - destination : destination, behavior: "smooth" });
    else viewport.scrollTo({ top: destination, behavior: "smooth" });
    reportScrolling();
  };
  const moveDrag = (pointer: PointerEvent, runtime: PointerRuntime) => {
    if (!viewport || !drag || pointer.pointerId !== drag.pointerId) return;
    const dx = pointer.clientX - drag.x;
    const dy = pointer.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    if (!drag.moved) {
      drag.moved = true;
      viewport.style.scrollSnapType = "none";
      viewport.style.userSelect = "none";
      viewport.style.cursor = "grabbing";
    }
    pointer.preventDefault();
    if (direction !== "y") {
      const max = xMax(viewport);
      const logicalX = Math.max(0, Math.min(max, drag.left + (reverseX ? dx : -dx)));
      runtime.scrollWriter.schedule(viewport, "x", reverseX ? max - logicalX : logicalX);
    }
    if (direction !== "x") {
      const max = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
      runtime.scrollWriter.schedule(viewport, "y", Math.max(0, Math.min(max, drag.top - dy)));
    }
  };
  const thumbGeometry = ({ position, max, viewport: extent }: BarMetrics) => {
    const track = Math.max(0, extent - 2 * (thumbConfig?.trackGap ?? 0));
    const length = max > 0 ? Math.min(track, Math.max(thumbConfig?.thumbMinSize ?? 24, track * extent / (extent + max))) : track;
    return { length, offset: max > 0 ? (reverseX ? 1 - position / max : position / max) * (track - length) : 0 };
  };
  const startThumbDrag = (event: PointerEvent) => {
    if (!viewport || !thumbConfig || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    thumbController?.abort();
    const track = event.currentTarget as HTMLDivElement;
    const thumb = track.querySelector<HTMLElement>(".ms-thumb");
    if (!thumb) return;
    thumbHeld = true;
    showBar();
    const trackRect = track.getBoundingClientRect();
    const thumbRect = thumb.getBoundingClientRect();
    const horizontal = direction === "x";
    const trackStart = horizontal ? trackRect.left : trackRect.top;
    const trackLength = horizontal ? trackRect.width : trackRect.height;
    const thumbStart = horizontal ? thumbRect.left : thumbRect.top;
    const thumbLength = horizontal ? thumbRect.width : thumbRect.height;
    const startPoint = horizontal ? event.clientX : event.clientY;
    const offset = (event.target as Element).closest(".ms-thumb")
      ? startPoint - thumbStart : thumbLength / 2;
    const update = (point: number) => {
      if (!viewport) return;
      const max = horizontal ? viewport.scrollWidth - viewport.clientWidth : viewport.scrollHeight - viewport.clientHeight;
      const travel = trackLength - thumbLength;
      const next = travel > 0 ? Math.max(0, Math.min(1, (point - trackStart - offset) / travel)) * max : 0;
      if (horizontal) writeX(viewport, reverseX ? max - next : next);
      else viewport.scrollTop = next;
    };
    update(startPoint);
    thumb.classList.add("ms-grabbing");
    const controller = new AbortController();
    thumbController = controller;
    document.addEventListener("pointermove", (move) => {
      if (move.pointerId !== event.pointerId) return;
      move.preventDefault();
      update(horizontal ? move.clientX : move.clientY);
    }, { signal: controller.signal });
    const finish = (end: PointerEvent) => {
      if (end.pointerId !== event.pointerId) return;
      thumb.classList.remove("ms-grabbing");
      controller.abort();
      if (thumbController === controller) thumbController = undefined;
      thumbHeld = false;
      scheduleBarHide();
    };
    document.addEventListener("pointerup", finish, { signal: controller.signal });
    document.addEventListener("pointercancel", finish, { signal: controller.signal });
  };
  const startSliderDrag = (event: PointerEvent) => {
    if (mode !== "slider" || !pageModel?.count || event.button !== 0) return;
    const slider = event.currentTarget as HTMLDivElement;
    const markers = Array.from(slider.querySelectorAll<HTMLElement>(".ms-slider-element"));
    if (markers.length < 2) return;
    const horizontal = direction === "x";
    const center = (element: HTMLElement) => {
      const rect = element.getBoundingClientRect();
      return horizontal ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
    };
    const markerStep = center(markers[1]) - center(markers[0]);
    if (!markerStep) return;
    const pressed = (event.target as Element).closest<HTMLElement>(".ms-slider-element");
    const slot = pressed ? markers.indexOf(pressed) : Math.max(0, Math.min(markers.length - 1,
      Math.round(((horizontal ? event.clientX : event.clientY) - center(markers[0])) / markerStep)));
    const firstPage = markerWindowed ? Number(markers[slot]?.getAttribute("ms-page")) : slot;
    if (!Number.isInteger(firstPage) || firstPage < 0) return;
    event.preventDefault();
    event.stopPropagation();
    sliderController?.abort();
    const controller = new AbortController();
    sliderController = controller;
    slider.classList.add("ms-grabbing");
    slider.style.cursor = "grabbing";
    thumbHeld = true;
    showBar();
    const startPoint = horizontal ? event.clientX : event.clientY;
    let lastPage = firstPage;
    const move = (pointer: PointerEvent) => {
      if (pointer.pointerId !== event.pointerId) return;
      pointer.preventDefault();
      const point = horizontal ? pointer.clientX : pointer.clientY;
      const target = Math.max(0, Math.min(pageModel?.count ? pageModel.count - 1 : 0,
        firstPage + Math.trunc((point - startPoint) / markerStep)));
      if (target === lastPage) return;
      for (let page = lastPage + Math.sign(target - lastPage); page !== target + Math.sign(target - lastPage); page += Math.sign(target - lastPage)) {
        goToPage(page, "bar");
      }
      lastPage = target;
    };
    const finish = (pointer: PointerEvent) => {
      if (pointer.pointerId !== event.pointerId) return;
      slider.classList.remove("ms-grabbing");
      slider.style.cursor = "grab";
      thumbHeld = false;
      scheduleBarHide();
      controller.abort();
      if (sliderController === controller) sliderController = undefined;
    };
    document.addEventListener("pointermove", move, { signal: controller.signal });
    document.addEventListener("pointerup", finish, { signal: controller.signal });
    document.addEventListener("pointercancel", finish, { signal: controller.signal });
  };

  const snapAlign = !pageMode ? undefined : !reverseX
    ? objectPages ? pageAlign : "start"
    : objectPages ? pageAlign === "start" ? "end" : pageAlign === "end" ? "start" : "center" : "end";
  const watchEmpty = (id: string | number, node: Element | null) => {
    if (!objects?.empty) return;
    emptyObservers.get(id)?.disconnect();
    emptyObservers.delete(id);
    emptyChecks.delete(id);
    if (!node) return;
    const check = () => {
      if (!node.isConnected) return;
      if (emptyMode === "clear") {
        if (deferLoadOnScroll && scrolling && !loadedContent.has(id)) return;
        if (node.children.length === 0) clearEmptyObject(id);
        return;
      }
      const placeholder = node.querySelector<HTMLElement>(":scope > .ms-empty-fallback");
      if (!placeholder) return;
      const empty = !Array.from(node.children).some((child) => child !== placeholder);
      placeholder.hidden = !empty;
    };
    emptyChecks.set(id, check);
    const observer = new MutationObserver(check);
    observer.observe(node, { childList: true, subtree: true });
    emptyObservers.set(id, observer);
    queueMicrotask(check);
  };
  const checkEmptyAfterClick = (event: Event, id: string | number) => {
    const trigger = typeof objects?.empty === "object" ? objects.empty.clickTrigger : undefined;
    if (!trigger) return;
    const { selector, delay = 0 } = typeof trigger === "string" ? { selector: trigger } : trigger;
    if (!(event.target as Element).closest(selector)) return;
    const timer = setTimeout(() => { emptyTimers.delete(timer); emptyChecks.get(id)?.(); }, delay);
    emptyTimers.add(timer);
  };
  const boxAt = (index: number) => boxes[activeRanks.get(index) ?? -1];
  const draw = (
    child: Renderable,
    index: number,
    metrics: LiveValue<Metrics>,
    layoutVersion: LiveValue<number>,
    measure: (width: number, height: number) => void,
    measureVariable: (id: string | number, size: number) => void,
  ) => {
    const positionStyle = ({ firstWidth: measuredWidth, firstHeight: measuredHeight, viewportWidth, viewportHeight }: Metrics) => {
      const box = boxAt(index);
      return {
        position: flowLayout ? "relative" : "absolute",
        right: fromRight && !flowLayout ? "0" : undefined,
        width: firstWidth ? measuredWidth > 0 ? `${measuredWidth}px` : "max-content" : fullWidth ? direction === "x" ? `${viewportWidth}px` : "100%" : autoWidth ? "max-content" : `${objectWidth}px`,
        height: firstHeight ? measuredHeight > 0 ? `${measuredHeight}px` : "max-content" : fullHeight ? direction === "y" ? `${viewportHeight}px` : "100%" : autoHeight ? "max-content" : `${objectHeight}px`,
        flex: flowLayout ? "none" : undefined,
        transform: box ? `translate(${fromRight ? -box.left : box.left}px, ${box.top}px)` : undefined,
        scrollSnapAlign: snapAlign,
      };
    };
    return (
      <div
        className="ms-object-box"
        ms-child={emptyMode === "clear" ? layoutVersion.map(() => (activeRanks.get(index) ?? -1) + 1) : index + 1}
        role={asList ? "listitem" : undefined}
        aria-setsize={asList ? layoutVersion.map(() => activeCount()) : undefined}
        aria-posinset={asList ? emptyMode === "clear" ? layoutVersion.map(() => (activeRanks.get(index) ?? -1) + 1) : index + 1 : undefined}
        ms-wrap-id={objects?.empty ? String(index) : undefined}
        onClick={objects?.empty ? (event) => checkEmptyAfterClick(event, index) : undefined}
        ref={(node) => {
          watchEmpty(index, node as Element | null);
          if (variableLayout) {
            variableObservers.get(index)?.disconnect();
            variableObservers.delete(index);
            if (!node) return;
            const element = node as HTMLDivElement;
            const read = () => {
              const rect = element.getBoundingClientRect();
              measureVariable(index, direction === "x" ? rect.width : rect.height);
            };
            if (typeof ResizeObserver !== "undefined") {
              const watcher = new ResizeObserver(read);
              variableObservers.set(index, watcher);
              watcher.observe(element);
            }
            read();
          } else if (index === 0 && measured) {
            firstObserver?.disconnect();
            firstObserver = undefined;
            const child = (node as HTMLDivElement | null)?.firstElementChild;
            if (!child) return;
            const read = () => {
              const rect = child.getBoundingClientRect();
              measure(rect.width, rect.height);
            };
            if (typeof ResizeObserver !== "undefined") {
              firstObserver = new ResizeObserver(read);
              firstObserver.observe(child);
            }
            read();
          }
        }}
        style={variableLayout ? layoutVersion.map(() => ({
          position: "absolute",
          right: reverseX ? "0" : undefined,
          width: fullWidth ? "100%" : autoWidth ? "max-content" : `${objectWidth}px`,
          height: fullHeight ? "100%" : autoHeight ? "max-content" : `${objectHeight}px`,
          transform: direction === "x" ? `translate(${(reverseX ? -1 : 1) * (variableLayout?.offset(activeRanks.get(index) ?? 0) ?? 0)}px, 0px)` : `translate(0px, ${variableLayout?.offset(activeRanks.get(index) ?? 0) ?? 0}px)`,
        })) : emptyMode === "clear" ? layoutVersion.map(() => positionStyle(metrics.get())) : metrics.map(positionStyle)}
      >
        {child}
        {emptyMode === "fallback" && <div className="ms-empty-fallback" hidden>{emptyFallback ?? index}</div>}
      </div>
    );
  };
  const deferredContent = (id: string | number, create: () => Renderable, version: LiveValue<number>) =>
    version.branch(() => {
      if (scrolling && !loadedContent.has(id)) {
        if (!variableLayout) return loadingFallback;
        const index = emptyMode === "clear" ? liveItems ? activeLiveRanks.get(id) : activeRanks.get(Number(id))
          : liveItems ? indexes.get(id) : Number(id);
        const size = index === undefined ? 50 : variableLayout.getSize(index);
        return <div style={direction === "x" ? { minWidth: `${size}px` } : { minHeight: `${size}px` }}>{loadingFallback}</div>;
      }
      loadedContent.add(id);
      return create();
    }, { key: () => scrolling && !loadedContent.has(id) ? "loading" : "loaded" });
  const liveRow = (id: string | number, layoutVersion: LiveValue<number>, measureVariable: (id: string | number, size: number) => void, deferVersion: LiveValue<number>) => {
    if (!liveItems || !renderItem) return null;
    liveList();
    if (!indexes.has(id)) return null;
    let lastIndex = indexes.get(id) ?? 0;
    let lastVisual = activeLiveRanks.get(id) ?? lastIndex;
    let lastItem = liveList()[lastIndex]!;
    const index = layoutVersion.map(() => {
      liveList();
      lastIndex = indexes.get(id) ?? lastIndex;
      lastVisual = emptyMode === "clear" ? activeLiveRanks.get(id) ?? lastVisual : lastIndex;
      return lastVisual;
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
        role={asList ? "listitem" : undefined}
        aria-setsize={asList ? layoutVersion.map(() => activeCount()) : undefined}
        aria-posinset={asList ? index.map((value) => value + 1) : undefined}
        ms-wrap-id={objects?.empty ? String(id) : undefined}
        onClick={objects?.empty ? (event) => checkEmptyAfterClick(event, id) : undefined}
        ref={(node) => {
          watchEmpty(id, node as Element | null);
          if (!variableLayout) return;
          variableObservers.get(id)?.disconnect();
          variableObservers.delete(id);
          if (!node) return;
          const element = node as HTMLDivElement;
          const read = () => {
            const rect = element.getBoundingClientRect();
            measureVariable(id, direction === "x" ? rect.width : rect.height);
          };
          if (typeof ResizeObserver !== "undefined") {
            const watcher = new ResizeObserver(read);
            variableObservers.set(id, watcher);
            watcher.observe(element);
          }
          read();
        }}
        style={variableLayout ? layoutVersion.map(() => {
          liveList();
          const value = emptyMode === "clear" ? activeLiveRanks.get(id) ?? 0 : indexes.get(id) ?? 0;
          return {
            position: "absolute",
            right: reverseX ? "0" : undefined,
            width: fullWidth ? "100%" : autoWidth ? "max-content" : `${objectWidth}px`,
            height: fullHeight ? "100%" : autoHeight ? "max-content" : `${objectHeight}px`,
            transform: direction === "x"
              ? `translate(${(reverseX ? -1 : 1) * (variableLayout?.offset(value) ?? 0)}px, 0px)`
              : `translate(0px, ${variableLayout?.offset(value) ?? 0}px)`,
          };
        }) : flowLayout ? flowStyle : layoutVersion.map(() => {
          liveList();
          const value = emptyMode === "clear" ? activeLiveRanks.get(id) ?? 0 : indexes.get(id) ?? 0;
          const box = uniform.boxes[value];
          return {
          position: "absolute",
          right: fromRight ? "0" : undefined,
          width: fullWidth ? "100%" : `${objectWidth}px`,
          height: fullHeight ? "100%" : `${objectHeight}px`,
          transform: box ? `translate(${fromRight ? -box.left : box.left}px, ${box.top}px)` : undefined,
          };
        })}
      >
        {deferLoadOnScroll && windowed ? deferredContent(id, () => renderItem(item, index), deferVersion) : renderItem(item, index)}
        {emptyMode === "fallback" && <div className="ms-empty-fallback" hidden>{emptyFallback ?? index.map((value) => value)}</div>}
      </div>
    );
  };
  const wrapperStyle = liveItems
    ? liveItems.map((list) => ({
        ...wrapperBaseStyle,
        position: "relative",
        display: flowLayout ? "flex" : undefined,
        flexDirection: flowLayout ? direction === "x" ? reverseX ? "row-reverse" : "row" : "column" : undefined,
        gap: flowLayout ? `${direction === "x" ? gapX : gapY}px` : undefined,
        width: direction === "x" ? flowLayout ? "max-content" : `${Math.max(0, list.length * step - gapX)}px` : resolvedWidth,
        height: direction === "y" ? flowLayout ? "max-content" : `${Math.max(0, list.length * step - gapY)}px` : resolvedHeight,
      }))
    : {
        ...wrapperBaseStyle,
        position: "relative",
        display: flowLayout ? "flex" : undefined,
        flexDirection: flowLayout ? direction === "x" ? reverseX ? "row-reverse" : "row" : "column" : undefined,
        gap: flowLayout ? `${direction === "x" ? gapX : gapY}px` : undefined,
        width: resolvedWidth,
        height: resolvedHeight,
      };
  const arrowButtonStyle = {
    pointerEvents: "auto",
    width: reservedArrowSize && direction === "y" ? "100%" : arrowConfig?.size || reservedArrowSize ? `${arrowSize}px` : undefined,
    height: reservedArrowSize && direction === "x" ? "100%" : arrowConfig?.size || reservedArrowSize ? `${arrowSize}px` : undefined,
  };
  const drawEdge = (side: "left" | "right" | "top" | "bottom", visibility: LiveValue<boolean>) => {
    const horizontal = side === "left" || side === "right";
    return <div className={visibility.map((visible) => `ms-edge ms-${side}${visible ? "" : " ms-disabled"}`)}
      style={visibility.map((visible) => ({
        position: "absolute", [side]: "0", pointerEvents: "none", containerType: "size",
        top: horizontal ? "0" : side === "top" ? "0" : undefined,
        left: horizontal ? side === "left" ? "0" : undefined : "0",
        width: horizontal ? edgeSize === undefined ? undefined : `${edgeSize}px` : "100%",
        height: horizontal ? "100%" : edgeSize === undefined ? undefined : `${edgeSize}px`,
        "--ms-edge-visibility": visible ? "1" : "0",
      }))}>
      <div className="ms-edge-inner" style={horizontal ? {
        position: "absolute", top: "0", left: "0", width: "100cqh", height: "100cqw",
        transformOrigin: "0 0",
        transform: side === "right" ? "rotate(90deg) translateY(-100%)" : "rotate(270deg) translateX(-100%)",
      } : {
        width: "100%", height: "100%", transform: side === "bottom" ? "rotate(180deg)" : undefined,
      }}>{edgeElement}</div>
    </div>;
  };

  const View = component(
    ({ $, acts, state, refs }) => (
      <div morph-scroll="" className={className} style={{ position: "relative", width: autoSize ? "100%" : `${width}px`, height: autoSize ? "100%" : `${height}px` }}>
        <div className="ms-content" style={{
          position: "relative",
          left: direction === "x" && reservedArrowSize ? `${reservedArrowSize}px` : undefined,
          top: direction === "y" && reservedArrowSize ? `${reservedArrowSize}px` : undefined,
          width: direction === "x" && reservedArrowSize ? `calc(100% - ${reservedArrowSize * 2}px)` : "100%",
          height: direction === "y" && reservedArrowSize ? `calc(100% - ${reservedArrowSize * 2}px)` : "100%",
        }} onMouseEnter={() => { barHovered = true; showBar(); }}
          onMouseLeave={() => { barHovered = false; hideBar(); }}>
          <div
            className="ms-viewport"
            tabIndex={0}
            style={$.touchAction.map((touchAction) => ({
              width: "100%",
              height: "100%",
              overflowX: direction !== "y" && (wheelEnabled || nativeBar) ? "auto" : "hidden",
              overflowY: direction !== "x" && (wheelEnabled || nativeBar) ? "auto" : "hidden",
              direction: "ltr",
              display: wrapper?.align ? "flex" : undefined,
              flexDirection: wrapper?.align ? direction === "x" ? "row" : "column" : undefined,
              justifyContent: wrapper?.align ? safeAlign(direction === "x" ? alignX : alignY) : undefined,
              alignItems: wrapper?.align ? safeAlign(direction === "x" ? alignY : alignX) : undefined,
              scrollSnapType: pageMode ? `${direction} mandatory` : undefined,
              cursor: controls?.drag ? "grab" : undefined,
              touchAction,
              scrollbarWidth: thumbConfig ? "none" : undefined,
              overflowAnchor: variableLayout ? "none" : undefined,
            }))}
            ref={(node) => {
              observer?.disconnect();
              observer = undefined;
              wrapperObserver?.disconnect();
              wrapperObserver = undefined;
              unsubscribeItems?.();
              unsubscribeItems = undefined;
              removeClickGuard?.();
              removeClickGuard = undefined;
              viewport = node as HTMLDivElement | null;
              if (!viewport) {
                if (attachedHandle) { writeHandle(null); attachedHandle = false; }
                return;
              }
              if (!attachedHandle) { writeHandle(handle); attachedHandle = true; }
              if (controls?.drag || wheelEnabled) {
                const current = viewport;
                const guard = (event: MouseEvent) => {
                  if (!suppressClick) return;
                  event.preventDefault();
                  event.stopImmediatePropagation();
                  suppressClick = false;
                };
                current.addEventListener("click", guard, true);
                removeClickGuard = () => current.removeEventListener("click", guard, true);
              }
              writeX(viewport, state.left);
              viewport.scrollTop = state.top;
              const current = viewport;
              const report = () => {
                reconcileEnd(current);
                acts.resizeViewport(current.clientWidth || width, current.clientHeight || height);
                updatePosition(current, state.visible, acts.report);
              };
              if (typeof ResizeObserver !== "undefined") {
                observer = new ResizeObserver(report);
                observer.observe(current);
                const wrapper = current.querySelector<HTMLElement>(".ms-objects-wrapper");
                if (wrapper && (stickX || stickY || pendingInitialEnd || pendingInitialEndX || pendingInitialEndY || reverseX)) {
                  wrapperObserver = new ResizeObserver(report);
                  wrapperObserver.observe(wrapper);
                }
              }
              if (liveItems) unsubscribeItems = liveItems.subscribe(() => {
                acts.reconcileItems();
                report();
              });
              report();
            }}
            onScroll={(event) => {
              const element = event.currentTarget as HTMLDivElement;
              if (pageMode) acts.resizeViewport(element.clientWidth, element.clientHeight);
              if (direction === "hybrid") {
                if (xMax(element) !== knownMaxX || Math.max(0, element.scrollHeight - element.clientHeight) !== knownMaxY) reconcileEnd(element);
                if (stickX) followingEndX = readX(element) >= knownMaxX - 1;
                if (stickY) followingEndY = element.scrollTop >= knownMaxY - 1;
                if (pendingInitialEndX && readX(element) > 0) pendingInitialEndX = false;
                if (pendingInitialEndY && element.scrollTop > 0) pendingInitialEndY = false;
              } else {
                if (reverseX && xMax(element) !== knownMax) reconcileEnd(element);
                if (stickAxis) followingEnd = axisPosition(element) >= knownMax - 1;
                if (pendingInitialEnd && axisPosition(element) > 0) pendingInitialEnd = false;
              }
              reportScrolling();
              updatePosition(element, state.visible, acts.report);
            }}
            onPointerDown={(event) => {
              const pointer = event as PointerEvent;
              const touch = pointer.pointerType === "touch";
              if (!viewport || drag || pointer.button !== 0 ||
                (!controls?.drag && !(touch && wheelEnabled)) || touch && pageMode && !pageModel?.count) return;
              const target = pointer.target as Element;
              if (target.closest(".ms-viewport") !== viewport) return;
              if (target.closest('[ms-custom-drag], [draggable="true"], [contenteditable], input, textarea, select')) return;
              if (direction === "x" ? viewport.scrollWidth <= viewport.clientWidth
                : direction === "y" ? viewport.scrollHeight <= viewport.clientHeight
                : viewport.scrollWidth <= viewport.clientWidth && viewport.scrollHeight <= viewport.clientHeight) return;
              if (touch) {
                const element = viewport;
                const runtime = refs.pointerRuntime.current ??= createPointerRuntime();
                if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(commandFrame);
                refs.clickedObject.current = "wrapp";
                refs.isDragging.current = false;
                handleMouseOrTouch({
                  scrollElement: element,
                  target: target as HTMLElement,
                  clickedObject: refs.clickedObject,
                  mode,
                  direction,
                  scrollStateRef: refs.pointerScrollState.current,
                  sizeLocal: [element.clientWidth, element.clientHeight],
                  smoothScroll: (position, axis, duration) => {
                    if (position === null) return null;
                    moveTo(axis === "x" ? reverseX ? xMax(element) - position : position : readX(element),
                      axis === "y" ? position : element.scrollTop, duration);
                    return null;
                  },
                  triggerUpdate: () => { reportScrolling(); updatePosition(element, state.visible, acts.report); },
                  setOverscroll: (axis, value) => {
                    pointerOverscroll[axis] = value;
                    const content = element.firstElementChild as HTMLElement | null;
                    if (content) content.style.transform = `translate3d(${pointerOverscroll.x}px, ${pointerOverscroll.y}px, 0)`;
                    onScrollPosition?.(readX(element), element.scrollTop,
                      { x: xMax(element), y: Math.max(0, element.scrollHeight - element.clientHeight) },
                      pointerOverscroll);
                  },
                  thumbSize: 0,
                  axisFromAtr: null,
                  duration: 200,
                  scrollBarEdge: [0, 0],
                  rafScrollAnim: refs.pointerScheduler.current,
                  isTouched: true,
                  gap: [gapX, gapY],
                  overscrollRef: refs.overscroll,
                  objLengthPerSize: [pageModel?.count ?? items.length, pageModel?.count ?? items.length],
                  pageModels: pageModel ? [pageModel, pageModel] : undefined,
                  isDraggingRef: refs.isDragging,
                  maxScrollSize: [xMax(element), Math.max(0, element.scrollHeight - element.clientHeight)],
                  emitNavigate: (reason, axis, from, to) => onNavigate?.({ reason, axis, from, to }),
                  pointerId: pointer.pointerId,
                  startPoint: { x: pointer.clientX, y: pointer.clientY },
                  runtime,
                  flipX: reverseX ? (value) => xMax(element) - value : undefined,
                  tasks: refs.pointerTasks.current,
                });
                document.addEventListener("pointerup", (up) => {
                  if (up.pointerId !== pointer.pointerId || !refs.isDragging.current) return;
                  suppressClick = true;
                  if (clearClickGuard !== undefined) clearTimeout(clearClickGuard);
                  clearClickGuard = setTimeout(() => { suppressClick = false; clearClickGuard = undefined; }, 0);
                }, { capture: true, signal: runtime.controller?.signal });
                return;
              }
              drag = { pointerId: pointer.pointerId, x: pointer.clientX, y: pointer.clientY, left: readX(viewport), top: viewport.scrollTop, moved: false };
              const runtime = refs.pointerRuntime.current ??= createPointerRuntime();
              runtime.controller?.abort();
              const controller = new AbortController();
              runtime.controller = controller;
              document.addEventListener("pointermove", (move) => moveDrag(move, runtime), { signal: controller.signal });
              document.addEventListener("pointerup", (up) => endDrag(up, runtime), { signal: controller.signal });
              document.addEventListener("pointercancel", (cancel) => endDrag(cancel, runtime), { signal: controller.signal });
            }}
            onDragStart={(event) => {
              if (drag) event.preventDefault();
            }}
            onKeyDown={(event) => {
              refs.heldWheelKeys.current.add((event as KeyboardEvent).code);
              if (!keysEnabled || !viewport) return;
              const key = (event as KeyboardEvent).key;
              const side = key === "ArrowRight" ? "right" : key === "ArrowLeft" ? "left"
                : key === "ArrowDown" ? "bottom" : key === "ArrowUp" ? "top" : undefined;
              if (!side) return;
              const target = event.target as Element;
              if (target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
              if (keysMode !== "focus" && (direction === "x" ? side === "top" || side === "bottom" : direction === "y" ? side === "left" || side === "right" : false)) return;
              event.preventDefault();
              event.stopPropagation();
              if (keysMode === "focus") {
                handle.moveFocus(side, { duration: 0, reason: "keys" });
              } else if (keysMode === "step") {
                handle.step(side, { reason: "keys" });
              } else {
                const delta = (side === "top" || side === (reverseX ? "right" : "left") ? -1 : 1) * keyStep;
                handle.pan(direction === "x" || direction === "hybrid" && (side === "left" || side === "right") ? { x: delta } : { y: delta }, { duration: 0, reason: "keys" });
              }
            }}
            onKeyUp={(event) => { refs.heldWheelKeys.current.delete((event as KeyboardEvent).code); }}
            onBlur={() => { refs.heldWheelKeys.current.clear(); }}
            onWheel={(event) => {
              const wheel = event as WheelEvent;
              const claimWheel = (moved: boolean) => {
                const now = performance.now();
                if (!moved && now - refs.lastWheelHandledAt.current > 200) return;
                refs.lastWheelHandledAt.current = now;
                wheel.preventDefault();
                wheel.stopPropagation();
              };
              if (pageMode && direction === "y" && wheel.deltaY !== 0) pendingNavigateReason = "wheel";
              if (direction === "hybrid" && wheelEnabled && wheelConfig?.changeDirection && viewport) {
                if (nativeWheelHasPriority(wheel, viewport)) return;
                const preferred = flipsWheel(wheel, refs.heldWheelKeys.current) ? "y" : "x";
                const axis = (preferred === "x" ? xMax(viewport) : viewport.scrollHeight - viewport.clientHeight) > 0
                  ? preferred : preferred === "x" ? "y" : "x";
                const rawDelta = axis === "x" ? wheel.deltaX || wheel.deltaY : wheel.deltaY || wheel.deltaX;
                const scale = wheel.deltaMode === WheelEvent.DOM_DELTA_LINE ? 40
                  : wheel.deltaMode === WheelEvent.DOM_DELTA_PAGE ? axis === "x" ? viewport.clientWidth : viewport.clientHeight : 1;
                const delta = rawDelta * scale;
                if (axis === "x") {
                  const previous = readX(viewport);
                  const next = Math.max(0, Math.min(xMax(viewport), previous + delta));
                  if (next !== previous) writeX(viewport, next);
                  claimWheel(next !== previous);
                } else {
                  const previous = viewport.scrollTop;
                  const next = Math.max(0, Math.min(viewport.scrollHeight - viewport.clientHeight, previous + delta));
                  if (next !== previous) viewport.scrollTop = next;
                  claimWheel(next !== previous);
                }
                return;
              }
              if (direction !== "x" || !wheelEnabled) return;
              if (wheel.deltaX !== 0 || wheel.deltaY === 0 || !viewport) return;
              if (nativeWheelHasPriority(wheel, viewport)) return;
              const max = xMax(viewport);
              const next = Math.max(0, Math.min(max, readX(viewport) + wheel.deltaY));
              if (next === readX(viewport)) { claimWheel(false); return; }
              if (pageMode) pendingNavigateReason = "wheel";
              writeX(viewport, next);
              claimWheel(true);
            }}
          >
            <div
              className="ms-objects-wrapper"
              role={asList ? "list" : undefined}
              style={!flowLayout ? $.layoutVersion.map(() => ({
                ...wrapperBaseStyle,
                position: "relative",
                width: direction === "y" && fullWidth ? resolvedWidth : `${uniform.width}px`,
                height: direction === "x" && fullHeight ? resolvedHeight : `${uniform.height}px`,
              })) : variableLayout ? $.layoutVersion.map(() => ({
                ...wrapperBaseStyle,
                position: "relative",
                width: direction === "x" ? `${variableLayout?.total() ?? 0}px` : resolvedWidth,
                height: direction === "y" ? `${variableLayout?.total() ?? 0}px` : resolvedHeight,
              })) : viewportPages
                ? direction === "x"
                  ? $.metrics.map(({ viewportWidth: value }) => ({
                      ...wrapperStyle,
                      width: `${items.length * value + Math.max(0, items.length - 1) * gapX}px`,
                    }))
                  : $.metrics.map(({ viewportHeight: value }) => ({
                      ...wrapperStyle,
                      height: `${items.length * value + Math.max(0, items.length - 1) * gapY}px`,
                    }))
                : objectPages ? $.insets.map(([before, after]) => ({
                ...wrapperStyle,
                paddingLeft: direction === "x" ? `${reverseX ? after : before}px` : undefined,
                paddingTop: direction === "y" ? `${before}px` : undefined,
                paddingRight: direction === "x" ? `${reverseX ? before : after}px` : undefined,
                paddingBottom: direction === "y" ? `${after}px` : undefined,
              })) : wrapperStyle}
            >
              {liveItems
                ? $.visible.each((id) => liveRow(id.get(), $.layoutVersion, acts.measureVariable, $.deferVersion))
                : windowed || emptyMode === "clear"
                ? $.visible.each((index) => {
                    const position = Number(index.get());
                    const child = items[position];
                    return child ? draw(deferLoadOnScroll ? deferredContent(position, () => child, $.deferVersion) : child, position, $.metrics, $.layoutVersion, acts.measure, acts.measureVariable) : null;
                  })
              : items.map((child, index) => draw(child, index, $.metrics, $.layoutVersion, acts.measure, acts.measureVariable))}
            </div>
          </div>
          {thumbConfig && (
            <div
              className="ms-bar"
              ref={(node) => {
                barElement = node as HTMLDivElement | null;
                if (barElement && thumbConfig.showOnHover) barElement.style.setProperty("--ms-bar-visibility", "0");
              }}
              aria-label="Scroll position"
              style={$.barMetrics.map(({ max }) => ({
                position: "absolute",
                display: max > 0 ? "block" : "none",
                right: direction === "y" && !barOnLeft ? `${thumbConfig.edgeGap}px` : undefined,
                bottom: direction === "x" && !thumbConfig.reverse ? `${thumbConfig.edgeGap}px` : undefined,
                top: direction === "y" ? `${thumbConfig.trackGap}px` : undefined,
                left: direction === "x" ? `${thumbConfig.trackGap}px` : barOnLeft ? `${thumbConfig.edgeGap}px` : undefined,
                ...(direction === "x" && thumbConfig.reverse ? { top: `${thumbConfig.edgeGap}px` } : {}),
                height: direction === "y" ? `calc(100% - ${2 * thumbConfig.trackGap}px)` : "fit-content",
                width: direction === "x" ? `calc(100% - ${2 * thumbConfig.trackGap}px)` : "fit-content",
                cursor: "pointer",
                touchAction: "none",
              }))}
              onPointerDown={(event) => startThumbDrag(event as PointerEvent)}
            >
              <div
                className="ms-thumb"
                style={$.barMetrics.map((metrics) => {
                  const { length, offset } = thumbGeometry(metrics);
                  return {
                    width: direction === "x" ? `${length}px` : "fit-content",
                    height: direction === "y" ? `${length}px` : "fit-content",
                    transform: direction === "x" ? `translateX(${offset}px)` : `translateY(${offset}px)`,
                    cursor: "grab",
                    userSelect: "none",
                  };
                })}
              >{thumbConfig.element}</div>
            </div>
          )}
        </div>
        {edge && <>
          {direction === "hybrid" ? <>
            {drawEdge(reverseX ? "right" : "left", $.edges.map(({ xBefore }) => xBefore))}
            {drawEdge(reverseX ? "left" : "right", $.edges.map(({ xAfter }) => xAfter))}
            {drawEdge("top", $.edges.map(({ yBefore }) => yBefore))}
            {drawEdge("bottom", $.edges.map(({ yAfter }) => yAfter))}
          </> : <>
            {drawEdge(direction === "x" ? reverseX ? "right" : "left" : "top", $.edges.map(({ before }) => before))}
            {drawEdge(direction === "x" ? reverseX ? "left" : "right" : "bottom", $.edges.map(({ after }) => after))}
          </>}
        </>}
        {pageMode && controls?.arrows && (
          <div className="ms-arrows" style={{ position: "absolute", left: reservedArrowSize ? "0" : direction === "x" ? "8px" : undefined, right: reservedArrowSize ? "0" : "8px", top: reservedArrowSize ? "0" : direction === "y" ? "8px" : undefined, bottom: reservedArrowSize ? "0" : "8px", display: "flex", flexDirection: direction === "y" ? "column" : reverseX ? "row-reverse" : "row", justifyContent: "space-between", pointerEvents: "none" }}>
            <button type="button" className="ms-arrow" aria-label="Previous page" style={arrowButtonStyle} onClick={() => stepPage(-1, "arrows")}>
              {arrowElement ? <span className="ms-arrow-icon" style={{ display: "flex", transform: direction === "x" ? reverseX ? undefined : "scaleX(-1)" : "rotate(-90deg)" }}>{arrowElement}</span> : direction === "x" ? reverseX ? "›" : "‹" : "↑"}
            </button>
            <button type="button" className="ms-arrow" aria-label="Next page" style={arrowButtonStyle} onClick={() => stepPage(1, "arrows")}>
              {arrowElement ? <span className="ms-arrow-icon" style={{ display: "flex", transform: direction === "y" ? "rotate(90deg)" : reverseX ? "scaleX(-1)" : undefined }}>{arrowElement}</span> : direction === "x" ? reverseX ? "‹" : "›" : "↓"}
            </button>
          </div>
        )}
        {markerConfig && (
          <div className={$.markerWindowStart.map((start) => `ms-slider${markerWindowed && start > 0 ? " ms-more-before" : ""}${markerWindowed && start + markerLimit < items.length ? " ms-more-after" : ""}`)}
            ms-windowed={markerWindowed ? "" : undefined} style={{
            position: "absolute",
            "--ms-bar-visibility": markerConfig.showOnHover ? "0" : undefined,
            left: direction === "x" ? "0" : barOnLeft ? `${markerConfig.edgeGap}px` : undefined,
            right: direction === "x" ? "0" : !barOnLeft ? `${markerConfig.edgeGap}px` : undefined,
            top: direction === "y" ? "50%" : markerConfig.reverse ? `${markerConfig.edgeGap}px` : undefined,
            bottom: direction === "x" && !markerConfig.reverse ? `${markerConfig.edgeGap}px` : undefined,
            transform: direction === "y" ? "translateY(-50%)" : undefined,
            display: "flex", flexDirection: direction === "y" ? "column" : reverseX ? "row-reverse" : "row",
            justifyContent: "center", gap: "8px", pointerEvents: "none",
            cursor: mode === "slider" ? "grab" : undefined,
            touchAction: mode === "slider" ? "none" : undefined,
          }} ref={(node) => { barElement = node as HTMLDivElement | null; }}
            onPointerDown={(event) => startSliderDrag(event as PointerEvent)}>
            {$.markerPages.each((page) => {
              const index = page.get();
              const marker = Array.isArray(markerConfig.element) ? markerConfig.element[index] : markerConfig.element;
              const current = $.activePage.map((active) => active === index ? "page" : undefined);
              return mode === "sliderMenu"
                ? <button type="button" className="ms-slider-element" ms-page={markerWindowed ? index : undefined}
                    style={{ pointerEvents: "auto" }} aria-label={`Go to page ${index + 1}`}
                    aria-current={current} onClick={() => goToPage(index, "bar")}>{marker}</button>
                : <div className="ms-slider-element" ms-page={markerWindowed ? index : undefined}
                    style={{ pointerEvents: "auto" }} aria-current={current}>{marker}</div>;
            })}
          </div>
        )}
      </div>
    ),
    [local],
  );

  return <View />;
}
