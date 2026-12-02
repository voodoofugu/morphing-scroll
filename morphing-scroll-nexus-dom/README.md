# morphing-scroll-nexus-dom

A `nexus-dom` renderer for Morphing Scroll. Version 0.1 covers one-axis native
scrolling, fixed-size virtualization, and naturally sized objects. It has a
smaller API than `morphing-scroll` 3.x. This is an integration preview; the
package is not ready to replace the React library in all its use cases.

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
overlapping rows mounted as the window moves. Use
`render={{ mode: "virtual", rootMargin: 100 }}` to mount objects before they
reach the viewport. Virtual rendering requires a numeric object size along
the scroll axis.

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
mouse, or pressing an
arrow key while the viewport is focused selects the same page. The current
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
| `objects.size` | `number \| [x, y]` | Object size. `"full"` fills the viewport; `"auto"` takes natural content size along the axis; `"firstChild"` measures the first static JSX child. Defaults to a full cross axis and auto scroll axis in scroll mode, or full viewport pages in slider modes. |
| `objects.gap` | `number \| [x, y]` | Space between objects. Default `0`. |
| `items` | `LiveValue<readonly { id: string \| number }[]>` | Reactive list, used with `renderItem`. |
| `renderItem` | `(item, index) => JSX` | Renders one live list item. |
| `direction` | `"x" \| "y"` | Scroll axis. Default `"y"`. A vertical wheel moves an `x` scroll. |
| `mode` | `"scroll" \| "slider" \| "sliderMenu"` | Default `"scroll"`. Slider modes use viewport pages unless `pages` selects objects. |
| `pages` | `"viewport" \| "object" \| { basis: "viewport" \| "object"; align?: "start" \| "center" \| "end" }` | Page stops for slider modes. Object pages require static, first-child-measured objects. |
| `controls.arrows` | `boolean \| { element: JSX; size?: number }` | Add previous and next page buttons in slider modes. One right-facing element is mirrored or rotated for the previous and vertical buttons. |
| `controls.drag` | `boolean` | Drag scrollable content with a mouse or pen. Touch continues to use native browser scrolling. |
| `controls.bar` | `JSX[] \| { element: JSX[]; edgeGap?: number }` | Custom page markers in `sliderMenu`. Supply one marker per viewport page. |
| `initialPosition` | `number \| [x, y]` | Initial scroll position in pixels. Default `0`. |
| `render` | `"virtual" \| { mode: "virtual"; rootMargin?: number }` | Virtualize fixed-size objects. |
| `className` | `string` | Class on the outer element. |
| `onScrollPosition` | `(left, top, max, overscroll) => void` | Reports pixels. `overscroll` is `{ x: 0, y: 0 }` in this version. |

`ResizeTracker` observes its wrapper's content-box size and calls
`onResize(rect)`. Its `measure` prop accepts `"inner"` (default),
`"outer"`, or `"all"`. `IntersectionTracker` observes its wrapper and
calls `onIntersection(entry)`; it accepts `root`, `threshold`, and
`rootMargin`. A two-number `rootMargin` is `[x, y]` in pixels.
Both trackers accept `className`, `style`, and `children`.

## Current limits

A reactive `$.items.each(...)` collection passed as one child is rejected;
pass `items={$.items}` and `renderItem` instead. A tracked parent update
can remount the scroll DOM in either mode, although the scroll position is
restored.

`"firstChild"` is available only for static JSX children without virtual
rendering. Object pages currently require it along the scroll axis. Measured
virtualization, hybrid scrolling, lazy rendering, drag momentum and nested gesture handoff, custom scroll
thumbs, arrow space reservation, edges, loops, and the other 3.x
controls are not implemented. This version uses the browser's native scrolling
and scrollbar.

## License

MIT
