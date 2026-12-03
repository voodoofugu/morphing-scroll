# morphing-scroll-nexus-dom

A `nexus-dom` renderer for Morphing Scroll. Version 0.1 covers one-axis native
scrolling, fixed-size and static measured windowing, and naturally sized objects. It has a
smaller API than `morphing-scroll` 3.x. This is an integration preview; the
package is not ready to replace the React library in all its use cases.
The [parity checklist](./PARITY.md) tracks the remaining 3.x behavior.

## Installation

```bash
npm install nexus-dom@^1.0.2 morphing-scroll-nexus-dom
```

`nexus-dom` is a required peer dependency. The package imports it from the
application and does not bundle a second renderer. Configure TypeScript's JSX
transform for `nexus-dom`:

```json
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "nexus-dom"
  }
}
```

Run the local browser playground with `npm run playground` from this package
directory. It exercises static and reactive lists, virtual rendering,
horizontal wheel scrolling, responsive sizing, and both trackers against the
local `nexus-dom` build.

Maintainers can run `npm run release:check` to test and stage the public
package. `npm run release:publish` repeats that check and publishes the staged
`publish` directory. The development package remains private.

## Example

```tsx
import { component, createApp, store } from "nexus-dom";
import { MorphScroll } from "morphing-scroll-nexus-dom";

const items = store({
  state: {
    items: Array.from({ length: 1_000 }, (_, index) => ({
      id: index,
      title: `Item ${index + 1}`,
    })),
  },
});

const List = component(
  ({ $ }) => (
    <MorphScroll
      size={[320, 240]}
      objects={{ size: [320, 48], gap: 8 }}
      items={$.items}
      renderItem={(item) => <div>{item.map((value) => value.title)}</div>}
      render="virtual"
    />
  ),
  [items],
);

createApp(<List />, "#app");
```

`items` accepts a live array whose objects have unique string or number
`id` fields. `renderItem` receives a live item binding and a live index
binding. For static content, pass JSX children instead; each child is one
scroll object, and fragments and arrays are flattened.

`render="virtual"` mounts only objects near the viewport and keeps
overlapping rows mounted as the window moves. `render="lazy"` also mounts
nearby objects but keeps them after they leave. Both work with static JSX or
keyed store items. Use
`render={{ mode: "virtual", rootMargin: 100 }}` to mount objects before they
reach the viewport. Static JSX and keyed live items may use `"auto"` along the
scroll axis: their sizes are measured as they enter the window. Keyed sizes
follow item ids through reorder and replacement.
In scroll mode, both window types expose `role="list"` on the wrapper and
`role="listitem"` with `aria-setsize` and `aria-posinset` on each mounted object.
These values follow empty-object clearing and live list changes.
`render={{ mode: "virtual", deferLoadOnScroll: true }}` keeps already loaded
content visible while scrolling and shows `fallback` for newly reached objects
until movement stops. Pass a node or `{ loading: node }`. In lazy mode, new
objects wait to mount until movement stops. Measured windows reserve the
estimated object size while a loading fallback is shown.
With `objects.empty: "fallback"`, an object with no element children keeps
its place and displays `fallback.empty`. A single fallback node serves both
loading and empty states; named `empty` falls back to named `loading` when
omitted. A changing object is checked again when its DOM children change.
`objects.empty: "clear"` removes empty objects from one-axis scroll layouts,
including fixed-size and natural-size static or live lists. With a virtual
window, an object is checked when it first mounts; unvisited objects still
occupy their estimated places. Slider modes and `"firstChild"` sizing do not
support clearing yet.

For a fixed two-axis grid, set `direction="hybrid"` and numeric `objects.size`.
`objects.lines` sets the exact number of columns with row order or rows with
column order; it defaults to one. Both axes accept native scrolling, mouse or
pen drag, keyboard focus, and `ref` commands. Virtual windows intersect both
viewport axes. Static children and keyed `items` can use `render="virtual"` or
`"lazy"`; `objects.empty: "clear"` closes gaps after empty cells. A pair in
`initialPosition` opens at either axis end, and `stickToEnd={[x, y]}` follows
growing content independently on each axis.
`trackVisibility` reports the lower visible fraction across x and y and marks
each clipped side on the object box.
`edge` renders four independent sides; `fromRight` swaps the physical x edges.
`wrapper` margins, minimum size, and alignment also work in fixed hybrid grids.
`controls.bar: true` keeps native scrollbars on both axes.

For page content with a natural height, omit `objects` and put one JSX object
inside a parent with a defined size:

```tsx
<MorphScroll size="auto">
  <main>Long page content</main>
</MorphScroll>
```

The default object size is `["full", "auto"]` for vertical scrolling and
`["auto", "full"]` for horizontal scrolling. Naturally sized objects use
normal CSS flow, including reactive `items` lists.

## Imperative commands

Pass a callback or mutable object as `ref` to access `MorphScrollHandle`.
The handle is set when the viewport mounts and cleared when it unmounts.
`scrollToObject` accepts a one-based position, a static JSX key, a live item
string ID, or the first static object with a matching `ms-group` attribute.
It also reaches objects outside a virtual render window. `duration: 0`
jumps immediately; a positive duration animates in milliseconds.

```tsx
import { createApp } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "morphing-scroll-nexus-dom";

const scroll = { current: null as MorphScrollHandle | null };
const items = Array.from({ length: 100 }, (_, id) => ({ id, title: `Item ${id}` }));

createApp(
  <MorphScroll ref={scroll} size={[320, 240]} render="virtual"
    objects={{ size: [320, 48] }}>
    {items.map((item) => <article key={item.id}>{item.title}</article>)}
  </MorphScroll>,
  "#app",
);

scroll.current?.scrollToObject(80, { duration: 0 });
scroll.current?.pan({ y: 120 });
```

The current one-axis implementation supports `scrollTo`, `scrollToObject`,
`step`, `pan`, and `moveFocus`. Focus follows cell geometry in fixed grids.
Mixed-size grid focus and some navigation events remain on the parity checklist.

For a horizontal slider with equal cells, `"firstChild"` measures the first
JSX child's rendered width and height. The object page model adds the room
needed to center the first and last cards. Arrow buttons and arrow keys while
the viewport has focus use those same stops:

```tsx
<MorphScroll
  direction="x"
  mode="slider"
  pages={{ basis: "object", align: "center" }}
  controls={{ arrows: true }}
  size="auto"
  objects={{ size: ["firstChild", "firstChild"], gap: 16 }}
>
  {cards}
</MorphScroll>
```

`sliderMenu` uses viewport-sized pages by default. Give `controls.bar` one
marker per slide. Clicking a marker, using an arrow button, dragging with a
mouse, or pressing an arrow key while the viewport is focused selects the same page. The current
marker has `aria-current="page"`:

```tsx
<MorphScroll
  direction="x"
  mode="sliderMenu"
  size="auto"
  controls={{
    drag: true,
    arrows: { element: <span>➜</span>, size: 44 },
    bar: {
      element: [<span>First</span>, <span>Second</span>],
      edgeGap: -44,
    },
  }}
>
  <article>First slide</article>
  <article>Second slide</article>
</MorphScroll>
```

## API

| Prop | Type | Meaning |
| --- | --- | --- |
| `size` | `number \| [x, y] \| "auto"` | Required viewport size. `"auto"` fills a parent with a defined size. |
| `wrapper` | `{ margin?, minSize?, align? }` | Space around the object wrapper, minimum size, and alignment when content is shorter than the viewport. `margin` accepts one number, `[x, y]`, or `[top, right, bottom, left]`; `minSize` accepts pixels or `"full"` (viewport minus margin); `align` accepts `"start"`, `"center"`, or `"end"`. The latter two also accept `[x, y]` pairs. |
| `objects.size` | `number \| [x, y]` | Object size. `"full"` fills the viewport; `"auto"` takes natural content size along the axis; `"firstChild"` measures the first static JSX child. Defaults to a full cross axis and auto scroll axis in scroll mode, or full viewport pages in slider modes. |
| `objects.gap` | `number \| [x, y]` | Space between objects. Default `0`. |
| `objects.lines` | `number` | Maximum number of cells across the scroll axis for numeric object sizes. Without it, as many cells fit as the viewport allows. Use `1` for a single row or column. |
| `objects.order` | `"row" \| "column"` | Fill rows or columns first. Default `"row"`. Numeric object sizes are required. |
| `objects.align` | `"start" \| "center" \| "end"` | Align the incomplete final row or column. Numeric object sizes are required. |
| `objects.empty` | `"clear" \| "fallback" \| { mode: "clear" \| "fallback"; clickTrigger?: string \| { selector: string; delay?: number } }` | Show `fallback.empty` in place or remove an object with no element children. `clickTrigger` also checks after a matching click. Clearing works in scroll mode without `"firstChild"` sizing. |
| `items` | `LiveValue<readonly { id: string \| number }[]>` | Reactive list, used with `renderItem`. |
| `renderItem` | `(item, index) => JSX` | Renders one live list item. |
| `direction` | `"x" \| "y" \| "hybrid"` | Scroll axis. Default `"y"`. A vertical wheel moves an `x` scroll. Hybrid currently supports fixed-size static and keyed live scroll objects, with optional virtual or lazy windows. |
| `fromRight` | `boolean` | Put the first horizontal object at the right and read the list leftward, including in fixed hybrid grids. Logical x positions still start at `0`; the viewport's physical `scrollLeft` remains left-based. In vertical mode, align a narrow object column and its bar to the right and left edges respectively. |
| `mode` | `"scroll" \| "slider" \| "sliderMenu"` | Default `"scroll"`. Slider modes use viewport pages unless `pages` selects objects. |
| `pages` | `"viewport" \| "object" \| { basis: "viewport" \| "object"; align?: "start" \| "center" \| "end" }` | Page stops for slider modes. Object pages require static, first-child-measured objects. |
| `controls.arrows` | `boolean \| JSX \| { element?: JSX; size?: number; reserveSpace?: boolean }` | Add previous and next page buttons in slider modes. One right-facing element, passed directly or by `element`, is mirrored or rotated for the previous and vertical buttons. `reserveSpace` moves the viewport between arrow strips of `size` pixels (40 by default). |
| `controls.drag` | `boolean` | Drag scrollable content with a mouse or pen. Touch content drag works with `drag` in slider modes, and with either `drag` or `wheel` in scroll mode. Basic touch dragging of one-axis slider markers and scroll thumbs is browser checked. |
| `controls.bar` | `boolean \| JSX \| JSX[] \| { element: JSX \| JSX[]; edgeGap?: number; trackGap?: number; thumbMinSize?: number; reverse?: boolean; showOnHover?: boolean; maxItems?: number }` | `true` leaves the native scrollbar visible. A JSX node makes a custom draggable thumb in scroll mode. In slider modes, one JSX marker is repeated for every page, or an array supplies separate markers. A `slider` bar can be dragged across pages. `maxItems` limits visible markers to a moving window; the limit is floored and clamped to at least 2. Hidden pages set `ms-more-before` / `ms-more-after` on `.ms-slider`. `reverse` moves the bar to the opposite side. `showOnHover` reports visibility as `--ms-bar-visibility` (`0` or `1`) and applies `ms-hover` / `ms-leave`; style these signals in application CSS. |
| `controls.wheel` | `boolean \| { changeDirection?: boolean; changeDirectionBtn?: string \| string[] }` | Map a vertical wheel to horizontal scrolling, while a nested native overflow takes the wheel until its edge. A horizontal rail keeps its wheel burst for 200 ms at the edge before handing it to an outer scroll. In hybrid mode `changeDirection` prioritizes x, and Shift temporarily gives it to y; `changeDirectionBtn` accepts key-code combinations. Diagonal wheel input uses the channel matching the selected axis, with line and page units converted to pixels. `false` disables native wheel scrolling but leaves commands available. Defaults to on in scroll mode and off in slider modes. |
| `controls.keys` | `boolean \| { mode?: "pan" \| "step" \| "focus"; step?: number }` | Arrow keys pan by 40 px in scroll mode and step pages in slider modes by default. `pan` accepts a custom pixel step; `focus` follows objects, including across fixed grids. Keys are enabled when `controls` is omitted, and disabled when an explicit `controls` set omits them. |
| `initialPosition` | `number \| "end" \| [x, y]` | Initial pixel position or content end. `"end"` waits for scrollable content and applies once. Default `0`. |
| `stickToEnd` | `boolean \| [boolean, boolean]` | Open at the end and follow content growth on either axis. Pauses when the reader scrolls away; resumes on returning to the end. |
| `render` | `"virtual" \| "lazy" \| { mode: "virtual" \| "lazy"; rootMargin?: number; deferLoadOnScroll?: boolean }` | Window fixed-size or measured natural-size objects. Lazy mode keeps previously mounted objects; deferred mode waits for scroll idle before loading new content. |
| `fallback` | `JSX \| { loading?: JSX; empty?: JSX }` | Loading node for deferred virtual objects and empty node for `objects.empty: "fallback"`. One node serves both states. |
| `trackVisibility` | `boolean` | Set `--ms-content-visibility` from `0` to `1` on each mounted object according to its visible fraction. |
| `edge` | `boolean \| JSX \| { element?: JSX; size?: number }` | Add before and after `.ms-edge` slots with `--ms-edge-visibility` (`0` or `1`) and `ms-disabled` at a closed edge. A single custom node is rotated to each side inside `.ms-edge-inner`. `size` sets strip thickness; without it, application CSS decides. |
| `className` | `string` | Class on the outer element. |
| `onScrollPosition` | `(left, top, max, overscroll) => void` | Reports pixels, including visual touch overscroll in scroll mode. |
| `onScrollingChange` | `(moving: boolean) => void` | Reports the start of scrolling and an idle state after 120 ms without a scroll event. |
| `onNavigate` | `(event: NavigateEvent) => void` | Reports a page turn with `reason`, `axis`, `from`, and `to`. Control turns report when requested; free slider scrolling reports after settling. |

`ResizeTracker` observes its wrapper's content-box size and calls
`onResize(rect)`. Its `measure` prop accepts `"inner"` (default),
`"outer"`, or `"all"`. `IntersectionTracker` observes its wrapper and
calls `onIntersection(entry)`; it accepts `root`, `threshold`, and
`rootMargin`. A two-number `rootMargin` is `[x, y]` in pixels.
Both trackers accept `className`, `style`, and `children`.

A short `controls` array such as `["wheel", "drag"]` enables those controls.
For a custom scroll thumb, pass one JSX element; `edgeGap` positions its track
from the viewport edge, `trackGap` shortens both ends, and `thumbMinSize`
sets the minimum thumb length. The native scrollbar is hidden while this bar
is shown:

```tsx
<MorphScroll
  size="auto"
  controls={{ bar: { element: <span className="thumb" />, edgeGap: 8, trackGap: 10, thumbMinSize: 100 } }}
>
  <article>Long page content</article>
</MorphScroll>
```

## Current limits

A reactive `$.items.each(...)` collection passed as one child is rejected;
pass `items={$.items}` and `renderItem` instead. A tracked parent update
can remount the scroll DOM in either mode, although the scroll position is
restored.

`"firstChild"` is available only for static JSX children without windowed
rendering. Object pages currently require it along the scroll axis. Hybrid
supports fixed-size static or keyed live objects in scroll mode; measured
hybrid objects, hybrid sliders, and custom bars remain pending.
Drag momentum, nested pointer gesture handoff, loops, and other 3.x controls
are also pending. This version uses native browser scrolling beneath its
optional custom bar.

## License

MIT
