# Changelog

## Unreleased

- Use the shared pointer handler for touch content drag in scroll and slider
  modes, including inertia, visual overscroll, object-page settling,
  right-origin movement, and two-axis scroll grids.
  Derive `touch-action` from measured scroll room so free axes remain native.
- Keep a controlled wheel burst at the edge for 200 ms before handing it to
  an outer scroll, while stopping consumed events from reaching ancestors.
- Use the matching diagonal wheel channel in hybrid direction switching and
  normalize line and page deltas to pixels.
- Keep both native scrollbars for `controls.bar: true` in fixed hybrid grids.
- Apply wrapper margins, minimum size, and alignment in fixed hybrid grids,
  including right-origin virtual windows and object commands.
- Render four independently enabled edges on fixed hybrid grids, including
  right-origin x sides.
- Report two-axis `trackVisibility` values and clipped-side classes in fixed
  hybrid grids.
- Prioritize horizontal wheel movement in hybrid grids with
  `controls.wheel.changeDirection`; Shift or configured key combinations switch
  axes temporarily, and an unavailable axis falls back to the other.
- Open fixed hybrid grids at `initialPosition="end"` on either axis and let a
  `stickToEnd` pair follow growing content per axis.
- Add fixed-size static and keyed live `direction="hybrid"` scroll grids with
  two-axis commands, drag, focus, row or column order, right origin, virtual
  windows, and empty-cell clearing.
- Keep the native scrollbar for `controls.bar: true` and accept a JSX node
  directly as `controls.arrows`.
- Let nested native overflow consume the wheel until its edge, and disable
  native wheel scrolling when `controls.wheel` is off while keeping commands.
- Expose list roles and ARIA positions for virtual and lazy scroll objects,
  updating their count after empty clearing or live list changes.
- Clear empty static and live objects from one-axis scroll layouts, including
  fixed-size and measured virtual windows, without remounting them repeatedly.
- Show `fallback.empty` for objects with no element children under
  `objects.empty: "fallback"`, updating when static or live content changes.
- Defer new virtual or lazy content until scroll idle with
  `render.deferLoadOnScroll`; show `fallback.loading` in virtual windows and
  reserve estimated space for measured objects.
- Render a custom `edge` node inside top, bottom, left, and right slots,
  rotating it with the side and exposing `ms-disabled` alongside the visibility
  variable. Bare `edge` and `edge` without a size leave thickness to CSS.
- Drag a `slider` bar across page markers, reporting each crossed page through
  `onNavigate`; support one marker element repeated for all pages.
- Keep `controls.bar.maxItems` page markers in a moving window, retaining
  shared marker DOM and reporting hidden pages at either end. End-position
  sliders now initialize their active page consistently.
- Place one-axis custom bars on the opposite side with `controls.bar.reverse`;
  report hover and scroll activity through `--ms-bar-visibility` and bar classes.
- Reserve space for slider arrows with `controls.arrows.reserveSpace`, using
  their size to recalculate viewport pages across resize and `fromRight`.
- Support `controls.keys` pan, step, and focus modes with a configurable pan
  distance; ordinary scrolls now use the React default 40 px key step.
- Move focus by cell geometry in fixed grids, including virtual objects and
  right-origin columns; keep a fully visible target in place.
- Lay out numeric objects in responsive rows or columns, with `objects.lines`,
  `order`, and last-line `align`; keep virtual and reactive grids positioned.
- Open at `initialPosition="end"` after content becomes scrollable, and keep
  growing one-axis content at the end with `stickToEnd` until the reader leaves it.
- Report one-axis page turns through `onNavigate`, including the control reason
  and settled free scrolling.
- Add one-axis `fromRight` layout and logical horizontal coordinates across
  scrolling, sliders, virtual windows, controls, and resize.
- Support one-axis wrapper margins, minimum sizes, and safe alignment for short
  content, including virtual objects and slider page targets.

## 0.1.0

- Add fixed-size vertical and horizontal scrolling through `nexus-dom`.
- Support responsive `size="auto"` and cross-axis `objects.size="full"`.
- Support naturally sized objects in normal flow, including live store lists.
- Measure static cells from their first child and align object slider pages,
  preserving the active page through container resize; add button and keyboard
  page stepping.
- Add viewport-sized `sliderMenu` pages with custom JSX markers and active page
  semantics, plus custom arrow icons. Use one live style binding for measured
  and viewport-sized cells.
- Add mouse and pen content dragging with page settling and click suppression
  after a completed drag.
- Add custom scroll thumbs with track clicking and dragging, plus page markers
  for object sliders. Accept the short controls array.
- Report object visibility and before/after edge presence for application CSS.
- Report scrolling activity and its idle transition.
- Let the outer scroll receive a vertical wheel when a horizontal rail reaches
  its edge.
- Add virtual rendering for static JSX and reactive store lists with keyed DOM retention.
- Add lazy rendering for fixed-size static and keyed store collections; visited
  objects stay mounted and removed keys are released.
- Measure static natural-size objects in a virtual window and reposition later
  rows when a mounted object changes size. Lazy mode keeps the visible row
  anchored when an earlier measured object grows.
- Preserve measured sizes by id for keyed store lists across reorder and
  replacement in both window modes.
- Expose a public scroll handle for pixel, object, page, pan, and focus commands,
  plus callbacks for changes to rendered keys.
- Port `ResizeTracker` and `IntersectionTracker`.
- Add a standalone browser playground for local integration checks.
- Ship ESM and CommonJS builds with declarations and a required `nexus-dom` peer.
