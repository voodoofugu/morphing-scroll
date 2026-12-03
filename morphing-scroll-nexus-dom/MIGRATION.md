# Moving from morphing-scroll 3.x

`morphing-scroll-nexus-dom` 0.1 is a separate package with a smaller API.
It is not a drop-in replacement for the React component.

1. Install `nexus-dom@^1.0.2` and `morphing-scroll-nexus-dom`. Set
   `jsxImportSource` to `nexus-dom` for the application.
2. Replace React children with Nexus DOM JSX. For a changing list, pass
   `items={$.items}` from a Nexus DOM store and a `renderItem` function.
   Each item needs a unique string or number `id`.
3. Use `size="auto"` when the parent has a defined size. Omit `objects` for
   naturally sized page content, or use `objects.size` with `"full"` across
   the axis and `"auto"` along it. Static JSX can use measured `"auto"` with
   virtual or lazy rendering, including keyed live items with stable ids.
   `"firstChild"` measures static JSX children but cannot
   be combined with virtual rendering or reactive `items` yet.
4. A horizontal object slider can use `mode="slider"`,
   `pages={{ basis: "object", align: "center" }}`, and
   `controls={{ arrows: true }}`. For viewport-sized project slides, use
   `mode="sliderMenu"` and pass one JSX marker per slide in `controls.bar`.
   A custom thumb now works in scroll mode, and object sliders accept custom
   page markers. `controls.arrows={{ size: 40, reserveSpace: true }}` leaves
   strips beside a one-axis slider and reduces its viewport accordingly.
   `controls.bar.reverse` moves a custom bar to the opposite side;
   `showOnHover` exposes `--ms-bar-visibility` and state classes for your CSS.
   A slider bar can limit visible page markers with `maxItems`; its marker
   window follows the active page and flags hidden pages at either end.
   `controls.bar: true` leaves the native scrollbar visible, and one JSX
   node can be passed directly as `controls.arrows`.
   In `mode="slider"`, dragging the bar chooses pages and reports each crossed
   page through `onNavigate`. One JSX marker is now repeated for every page;
   an array still supplies distinct markers.
   Drag momentum and nested pointer gesture handoff are still pending.
   `trackVisibility` and `edge={{ size }}` expose visibility variables for
   application CSS without imposing a default edge appearance.
   `edge` also accepts one JSX node, or `{ element, size }`; the node rotates
   inside `.ms-edge-inner` and an unavailable side receives `ms-disabled`.
   A `ref` now exposes one-axis scroll and focus commands; use
   `onRenderedKeysChange` to observe the objects currently mounted by a
   virtual or lazy window.
   `initialPosition="end"` opens at the end once content is scrollable;
   `stickToEnd` follows later growth until the reader scrolls away. In fixed
   hybrid grids, a pair sets the axes independently. In one-axis sliders,
   `onNavigate` reports page turns with the same `reason`, `axis`,
   `from`, and `to` fields as the React version. Hybrid axis pairs and the
   remaining gesture paths still need parity work.
   `fromRight` mirrors one-axis horizontal lists and keeps public x positions
   measured from the first object; the viewport's physical `scrollLeft`
   still measures from its left edge. For vertical lists it moves a narrow
   object column right and the custom bar left.
   `wrapper` now accepts `margin`, `minSize`, and `align` for one-axis layouts.
   Margins enter virtual object positions and slider page stops; `"full"`
   minimum size subtracts those margins from the viewport.
   `controls.keys` accepts `pan`, `step`, and `focus` modes. In ordinary scroll
   mode, arrow keys pan 40 px by default; an explicit `controls` set must name
   `keys` to enable them.
   A nested native overflow now takes the wheel before a horizontal rail;
   `controls.wheel: false` disables the rail's native wheel scrolling while
   commands can still move it. In hybrid mode, `controls.wheel.changeDirection`
   gives the wheel to x; Shift or `changeDirectionBtn` temporarily gives it to y.
   Touch content drag uses the shared pointer handler when `controls.drag` is
   enabled; scroll mode also accepts touch when `controls.wheel` is enabled.
   Scroll mode has momentum and visual overscroll, while slider content drag
   settles on its page model. Basic touch dragging of a custom thumb or slider
   marker bar works; advanced bar gestures and nested pointer handoff still
   need work.
   Numeric `objects.size` now fills as many cross-axis cells as fit, as in the
   React version. Set `objects.lines: 1` for a single row or column; use
   `objects.order` and `objects.align` for placement of a fixed-size grid.
   Mixed-size grids still need parity work.
   A fixed-size static or keyed live grid can now use `direction="hybrid"` in scroll mode.
   `objects.lines` fixes its column or row count, and virtual windows follow
   both axes, including a right origin. `objects.empty: "clear"` closes gaps
   for either collection. `trackVisibility` reports the lower visible fraction
   of the two axes and the clipped sides. `edge` renders four independently
   enabled sides. `wrapper` margins, minimum size, and alignment apply on both
   axes. `controls.bar: true` keeps native scrollbars on both hybrid axes.
   Hybrid sliders, measured items, and custom bars still need parity work.
   `render={{ mode: "virtual", deferLoadOnScroll: true }}` now holds new
   content until scrolling stops; `fallback` or `{ loading }` supplies its
   temporary node. In lazy mode, new rows wait without mounting a placeholder.
   `objects.empty: "fallback"` keeps an empty object's place and displays
   `fallback.empty`. `objects.empty: "clear"` removes empty static and live
   objects from a one-axis scroll layout, including measured virtual windows.
   Slider modes and `"firstChild"` sizing still require parity work.
5. Review the [current limits](./README.md#current-limits) before moving a
   3.x use case that depends on controls, gestures, pages, or loops.

The object wrapper keeps the `.ms-content`, `.ms-viewport`,
`.ms-objects-wrapper`, and `.ms-object-box` class names. Check custom CSS
against the new DOM and native scrollbar before replacing an existing scroll.
