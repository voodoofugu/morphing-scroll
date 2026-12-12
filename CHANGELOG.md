## [3.4.1] - 2026-12-12

### Changed

- Standardize README headings and place `Documentation` after `About`. The
  documentation site omits that README-only section while retaining its
  Playground guidance on GitHub and npm.

## [3.4.0] - 2026-11-14

### Added

- **Slider pages can follow objects instead of viewport-sized screens.** The
  new `pages` prop supports object stops, start/centre/end alignment and
  independent x/y settings in `direction="hybrid"`; the same page model is
  shared by gestures, controls, focus, navigation events and ref commands.

### Changed

- **Larger `controls.bar.maxItems` windows keep the active marker nearer the
  centre.** Limits of `5` or more retain two markers in the movement direction;
  limits below `5` preserve the existing one-marker buffer.

## [3.3.0] - 2026-11-08

### Changed

- **Pointer dragging now commits at most one scroll position per frame.** Input
  remains synchronous for axis ownership, while redundant intermediate DOM
  writes are coalesced without losing the final position before release.
- **Touch inertia follows the measured release instead of a fixed minimum.**
  Coalesced pointer samples keep velocity stable across event rates, a slow
  release no longer turns into an artificial glide, and reduced resistance
  keeps fast flicks responsive. Momentum reaching an edge continues as a
  viewport-scaled touch rubber-band before settling back.
- **Trackpad scrolling no longer receives a second easing tail.** Small or
  fractional pixel-delta bursts follow their system acceleration directly;
  discrete mouse-wheel notches keep the library's smoothing.

### Fixed

- **`ms-outside-*` ignores subpixel edge rounding.** A fully visible object no
  longer keeps a side class when fractional viewport geometry and the browser's
  scroll position differ by at most one CSS pixel.
- **`--ms-content-visibility` now reports thousandths.** Its `0.001` step
  reduces stepping in scroll-driven CSS animations without exposing raw
  subpixel noise.

## [3.2.2] - 2026-11-07

### Fixed

- **`onScrollingChange` now covers the complete rubber-band lifecycle.** It
  stays active while content is pulled beyond an edge and until every
  overscroll axis has returned to zero, without interrupting overlapping
  native scroll motion.

## [3.2.1] - 2026-10-26

### Added

- **limited slider bars expose hidden pages.** Without `loop`, `.ms-slider`
  receives `ms-more-before` and `ms-more-after` for styling its edge markers.

### Changed

- **the documentation is now the site entry point.** The interactive API
  reference lives at the project root and the playground at `/playground/`.
  Live demos replace the static snippet and banner inside each `Example`
  section on the site, while README keeps both for GitHub and npm.

### Fixed

- **`controls.bar.maxItems` keeps at least two page markers.** Values below
  `2` are normalized to `2`, so the active page always retains a neighbour.

## [3.2.0] - 2026-10-23

### Added

- **arrow boxes expose their geometry through CSS variables.**
  Their inline-owned position and cross-axis length can be overridden through
  `--ms-arrow-*`; thickness remains tied to `arrows.size` and `reserveSpace`.
- **slider bars can limit their visible page markers.**
  `controls.bar.maxItems` keeps a moving window of `.ms-slider-item` elements
  around the active page in `slider` and `sliderMenu` modes.
- **`onScrollPosition` now reports rubber-band displacement.** Its fourth
  argument is `{ x, y }` in pixels and updates while content is pulled beyond
  an edge and while it settles back, enabling pull-to-refresh indicators and
  other custom edge interactions.

### Changed

- **the rubber band now settles with an ease-out curve.** It releases tension
  quickly and comes gently to rest instead of returning at a constant speed.
- **the content drag cursor now reflects available movement.** `grab` appears
  only when the configured axis has content beyond the viewport.

### Fixed

- **slider bars now count a partial final page consistently.** The same
  content produces the same markers with and without `loop`; wrapper margins
  do not create an extra page.
- **nested drag now keeps one axis and owner for the whole gesture.** A
  cross-axis gesture can be routed outward only when its direction is first
  chosen; an owned mouse or touch drag stays with MorphScroll and rubber-bands
  at the edge instead of moving a parent or leaving a stuck `grab` cursor.
- **only an eligible outer MorphScroll can receive that initial gesture.**
  Desktop requires `controls.drag`; touch can also use `controls.wheel`.
  Direction is measured from `pointerdown`, and the previous owner cleans up
  its cursor and `ms-grabbing` state before routing the gesture.
- **native overflow is a boundary for drag relay and gets wheel priority.** A
  nested native scroll consumes wheel input while it has room, then lets the
  next input continue outward. An owned content drag is never transferred to
  native scrolling at the edge.
- **touch ownership is reliable inside native overflow.** Dynamic
  `touch-action` leaves unused axes to the browser, while content, custom
  thumbs and slider bars retain an axis they claimed. Bar-only controls and
  empty hybrid scrolls are covered too.
- **object-form props now update without a remount.** Structural dependencies
  no longer confuse objects, arrays or fractional values with one another, so
  disabling `wheel` and switching controls, edges or render modes takes effect
  immediately.

## [3.1.0] - 2026-09-22

### Added

- **`trackVisibility` now also says which way an object is leaving.** The box
  takes the class of the side cutting it — `ms-outside-top`,
  `ms-outside-right`, `ms-outside-bottom` or `ms-outside-left`. A side that
  cuts nothing is not named, so a rule reaches the objects it is about and
  nobody else. How much is cut was already known —
  `--ms-content-visibility` — and the two go together, the class saying
  where, the variable how far:

  ```css
  .ms-object-box.ms-outside-top .card { --y: -1; }
  .ms-object-box.ms-outside-bottom .card { --y: 1; }

  .card {
    opacity: var(--ms-content-visibility, 1);
    translate: 0 calc(var(--y, 0) * (1 - var(--ms-content-visibility, 1)) * 12px);
  }
  ```

  Only the axes the scroll moves along are named, so a `y` scroll never
  speaks of left or right; an object the window cannot fit is outside on both
  of its sides and says so; and the sides are the ones the eye sees, which a
  list running from the right does not change.
- **every object box carries `ms-child`, its place in the list.** It is the
  same number `scrollToObject` takes, counted from one, as `:nth-child()`
  counts — so neither the library nor a stylesheet has to think twice about
  it. `:nth-child()` itself cannot stand in: it counts the boxes in the
  document, and under `render` only a handful of them are there, so the fifth
  in the DOM can be the hundredth in the list.

### Fixed

- **the rubber band at an edge went unreported.** Pulling the content past an
  edge moves the content itself, while the scroll stays where it is — it has
  nowhere left to go. The ratio was counted from the scroll alone, so an
  object dragged half out from under the window went on calling itself whole,
  and the side it was leaving by went unnamed. Both now follow the content.

### Changed

- **`trackVisibility` now reports in hundredths.** The ratio moved in tenths,
  and ten steps over the whole way are plain to see on anything tied to them —
  an object did not appear so much as arrive in stages. It moves a hundredth
  at a time now, which the eye reads as continuous, while the style is still
  recalculated only when the number really changed.

## [3.0.4] - 2026-09-21

### Changed

- **the description was corrected.** It claimed the library ships no styling
  of its own, which is untrue: it styles what it cannot work without — sizes,
  places, the parts it moves — inline, and goes no further. The playground
  section now opens with the documentation, where the dashboard and the rest
  are a click away, and the flaming thumb, which belongs to an article and not
  to a readme, is gone from it.

## [3.0.3] - 2026-09-21

### Fixed

- **`ms-grabbing` landed inside a dragged thumb instead of on it.** The class
  went to whatever element the pointer happened to hit, so a thumb filled with
  your own element got the class on that element, and `.ms-thumb` — the part
  the library moves, and the one worth styling — got nothing. It now marks the
  library's own element, the way it always did for a slider and for the
  content: `.ms-thumb`, `.ms-slider`, `.ms-viewport`.
- **the end of a scroll never quite arrived.** An edge went on glowing at the
  very bottom, and an arrow pointing that way stayed alive with nowhere left
  to go. The content is measured in fractions of a pixel, while the browser
  reports a whole `scrollTop` and clamps it to a whole limit of its own — so a
  leftover of under a pixel stood between them, and the end never counted as
  reached. Both ends now allow for that pixel, as the start always did.
- **the wheel over a partly visible scroll made the page twitch.** The scroll
  takes focus on a wheel so the keys work, and the browser answered by pulling
  the page far enough to show the whole of it. Every notch of the wheel moved
  the page down to reveal the scroll and back up as the scrolling went on, and
  once the scroll had nowhere left to go, that shudder was all that happened.
  Focus is now taken quietly, and the page stays where the reader put it.
- **Safari selected the page text under a drag.** A drag turns text selection
  off for as long as it lasts, but it did so through a style, and WebKit had
  already decided the selection was on its way by the time that style was
  read. The drag now turns the selection down at the event as well, so the
  text stays untouched wherever the gesture goes.

## [3.0.2] - 2026-09-19

### Changed

- **the documentation was updated.** The editor hints of the public API were
  fixed and brought to one shape: `<MorphScroll>` had none of its own at all,
  and `fromRight` was missing from the list of props.

## [3.0.1] - 2026-09-11

### Fixed

- **a scroll that moves one way took every drag and threw away the part
  going across it.** A horizontal strip inside a vertical list stopped the
  list: a mouse drag or a finger going down over the strip was taken by the
  strip, which cannot go down, and the list around it stood still. The first
  few pixels now decide whose gesture it is — along the axis it stays, across
  it goes to whoever outside can move that way, the way nested native
  scrolling divides it. With nobody there it stays where it started.
- **a finger on a plain page could not get past a horizontal strip.** With
  no MorphScroll around it there was nobody for the library to hand a
  vertical swipe to, and the browser was told to pan nothing itself — so
  neither the strip nor the page moved. A scroll that moves one way, sitting
  outside any other MorphScroll, now leaves the pan across it to the browser.
  Nested ones do not: the library hands their swipe to the MorphScroll
  around them, and where that one shows the browser's own scrollbar
  (`bar: true`) the browser would take the swipe over halfway and drive it
  natively, past its momentum and its logic.
- **the wheel had the same trap on a trackpad.** A diagonal going mostly down
  over a horizontal strip moved the strip by a couple of pixels and
  swallowed the rest, because any sideways delta at all silenced the
  vertical one. Such a diagonal now goes outward when something outside can
  scroll that way. A mouse, having no sideways channel, still drives a
  horizontal list with the vertical wheel, and a list with nothing around it
  to scroll keeps the whole diagonal.
- **the thumb of a nested scroll dragged the scroll around it too.** The bar
  sits outside its own scroll's viewport but inside the outer one's, so a
  press on it reached the outer as a drag of its content: the thumb moved its
  list, and every wobble of the hand moved the one around it. The press a bar
  starts its gesture with now stays with that bar.
- **a held arrow key crawled.** Each repeat started the step over from the
  middle of the previous one, so the target never ran ahead of the scroll: a
  second of holding travelled about a sixth of what a native scroll does.
  Repeats now add to where the step is going, and a step takes about as long
  as a native one — never longer than `duration`, so `0` still jumps.

## [3.0.0] - 2026-09-10

A rewrite of the whole library: instance isolation, an API cleanup, new
layout and scrolling work, and a combination pass over the entire prop
surface behind it. Everything breaking is listed under Migration, with what
to change.

### Migration

#### Props

| 2.x                                     | 3.0                                                        |
| --------------------------------------- | ---------------------------------------------------------- |
| `type="slider"`                         | `mode="slider"`                                            |
| `render={{ type: "virtual" }}`          | `render={{ mode: "virtual" }}`                             |
| `render={{ stopLoadOnScroll: true }}`   | `render={{ deferLoadOnScroll: true }}`                     |
| `wheel: { changeDirectionKey: "KeyX" }` | `wheel: { changeDirectionBtn: "KeyX" }`                    |
| `scrollPosition={{ value, updater }}`   | `ref.current.scrollTo(value)` — see below                  |
| `scrollPosition={10}`                   | `initialPosition={10}`, or `scrollTo(10)` for a later move |
| `scrollPosition="end"`                  | `stickToEnd`                                               |
| `scrollPosition={{ duration: 400 }}`    | `duration={400}`                                           |
| `edgeGradient="#fff"`                   | `edge` + your CSS                                          |
| `edgeGradient={{ color, size }}`        | `edge` + your CSS, or `edge={<Node />}`                    |
| `controls={{ progressElement: X }}`     | `controls={{ bar: X }}`                                    |
| `progressReverse={true}`                | `controls={{ bar: { reverse: true } }}`                    |
| `scrollBarOnHover={true}`               | `controls={{ bar: { showOnHover: true } }}`                |
| `scrollBarEdge={10}`                    | `controls={{ bar: { trackGap: 10 } }}`                     |
| `thumbMinSize={24}`                     | `controls={{ bar: { thumbMinSize: 24 } }}`                 |
| `elementsAlign="center"`                | `objects={{ align: "center" }}`                            |
| `elementsDirection="column"`            | `objects={{ order: "column" }}`                            |
| `emptyElements="clear"`                 | `objects={{ empty: "clear" }}`                             |
| `objectsSize={100}`                     | `objects={{ size: 100 }}`                                  |
| `gap={10}`                              | `objects={{ gap: 10 }}`                                    |
| `crossCount={2}`                        | `objects={{ lines: 2 }}`                                   |
| `objectsSize="size"`                    | `objects={{ size: "full" }}`                               |
| `dragScroll`                            | `autoScrollOnDrag`                                         |
| `wrapperMargin={10}`                    | `wrapper={{ margin: 10 }}`                                 |
| `wrapperMinSize="full"`                 | `wrapper={{ minSize: "full" }}`                            |
| `wrapperAlign="center"`                 | `wrapper={{ align: "center" }}`                            |
| `onScrollValue`                         | `onScrollPosition`                                         |
| `isScrolling`                           | `onScrollingChange`                                        |
| `arrows: { contentReduce: true }`       | `arrows: { reserveSpace: true }`                           |
| `arrows: { loop: true }`                | `loop` — see below                                         |
| `<IntersectionTracker visibleContent>`  | `<IntersectionTracker>` — that is the only behaviour now   |
| `progressTrigger={{ … }}`               | `controls={{ … }}`                                         |
| `progressTrigger={{ content: true }}`   | `controls={{ drag: true }}`                                |

Everything about the scrollbar now lives inside `controls.bar`, the
same way everything about the arrows already lived inside
`controls.arrows`. Four top-level props are gone, and the names lose
the prefixes they no longer need:

```tsx
controls={{
  wheel: true,
  bar: {
    element: <Thumb />,
    edgeGap: 8,        // new: distance from the side the bar sits on
    trackGap: 10,      // was scrollBarEdge
    reverse: true,     // was progressReverse
    showOnHover: true, // was scrollBarOnHover
    thumbMinSize: 24,
  },
}}
```

`controls` also accepts a name or a list of names —
`"wheel"`, `["wheel", "drag"]`, `"bar"` — which is the same as
`{ wheel: true }` and `{ wheel: true, drag: true }`. The object form is
unchanged.

What you write **replaces** the default rather than adding to it, the way
`progressTrigger` did: `{ wheel: true, keys: true }` is what an unwritten prop
means, and writing anything makes that the whole set — `{ bar: <Thumb /> }` is
a bar and nothing else. The list it replaces is longer now, so name what you
want: a 2.x scroll that leant on `progressTrigger` being absent had the wheel,
and one that named a bar never did.

#### IntersectionTracker only watches now

It used to hide its children until they came into view, and `visibleContent`
turned that off — which is how it was actually used, since the sentinel case
("tell me when this is seen") had to opt out of the hiding first.

Hiding by visibility is what `MorphScroll`'s `render` is for, and it does it
better: it works from positions instead of an observer per element. So the
tracker stopped doing it. `visibleContent` is gone, children are always
rendered, and a sentinel is one prop:

```tsx
<IntersectionTracker onIntersection={loadMore}>{children}</IntersectionTracker>
```

It also stopped re-rendering its subtree every time visibility flipped —
there is no state left in it to change.

#### One box, one prop

Three props described the same internal box, the way four props once
described the scrollbar:

```tsx
wrapper={{ margin: 10, minSize: "full", align: "center" }}
```

Between this, the bar and the objects, the top level goes from 28 props to
20 — and nothing was lost on the way: every one of them is still there, in
the group it was always about.

#### One way to fill an empty object

`emptyObjects` accepted a placeholder four ways — a bare node, the word
`"fallback"` plus the `fallback` prop, `mode: { fallback }`, and the `fallback`
prop again as the one the others fell back to. The type could not tell the
first ones apart either, because `React.ReactNode` in the union swallowed the
string literals: `emptyObjects="clearr"` compiled, with no completion for
`"clear"` anywhere.

`objects.empty` now says only what to do with an empty object, and `fallback`
says what to show — in one place, for every occasion there is:

```tsx
objects={{ empty: "clear" }}
objects={{ empty: "fallback" }}
objects={{ empty: { mode: "clear", clickTrigger: ".btn" } }}

fallback={<Skeleton />}                                  // stands in everywhere
fallback={{ loading: <Skeleton />, empty: <p>none</p> }} // told apart by name
```

`emptyObjects={<Empty />}` and `mode: { fallback: <Empty /> }` are gone; both
become `objects={{ empty: "fallback" }}` with `fallback={{ empty: <Empty /> }}`.

#### Names that described something else

Six names pointed away from what they do:

- `progressTrigger` was named after `progressElement`, which is itself gone.
  What the prop holds is everything that can move the scroll — the wheel, the
  keys, a drag, and the two it draws for you, the bar and the arrows. Some of
  them are visible and some are not, but they are all controls, so it is
  `controls`.
- `controls.content` said what gets dragged; its neighbours all say what does
  the dragging. It is `controls.drag`, next to `wheel` and `keys`.
- `dragScroll` was not "scroll by dragging" — that is
  `controls.drag`. It is the autoscroll that runs near the edges
  while you drag an element across the list, so it is `autoScrollOnDrag`.
- `edgeGradient` no longer draws a gradient; it marks the cut-off edges and
  reports them. It is `edge`, next to `bar` and `arrows`.
- `isScrolling` was a callback wearing a predicate's name, sitting beside
  `onScrollValue` and `onRenderedKeysChange`. It is `onScrollingChange`,
  and `onScrollValue` — which reports a position, not a "value" — is
  `onScrollPosition`.
- `arrows.contentReduce` did not say what shrinks or why. The arrows take a
  strip away from the content, so it is `arrows.reserveSpace`.

#### One word per thing

`element` used to mean four different things at once: the scrolling viewport
(`.ms-element`), a child (`elementsAlign`, `emptyElements`), a slider dot
(`.ms-slider-element`) and the node you hand in (`bar.element`). A child is
an **object** everywhere now — the word `.ms-object-box` already used — and
`element` is left to mean only the node you pass:

| 2.x                  | 3.0                |
| -------------------- | ------------------ |
| `.ms-element`        | `.ms-viewport`     |
| `.ms-empty-element`  | `.ms-empty-object` |
| `.ms-slider-element` | `.ms-slider-item`  |

`objectsSize` used `"size"` for "same as the `size` prop" while
`wrapperMinSize` spelled the same idea `"full"`. Both say `"full"` now.

#### Everything about the objects in one place

Six props described the same thing from different sides, all wearing the
prefix that said so. They are one group now, the way `wrapper` and
`controls` already were:

```tsx
objects={{ size: 100, gap: 10 }}

objects={{
  size: [150, 112],
  gap: [10, 20],
  lines: 3,
  align: "center",
  order: "column",
  empty: "clear",
}}
```

Two of them are written in almost every scroll — `size` and `gap` — so the
group is rarely a single key, and `gap` at the top level never said between
what: `edgeGap` and `trackGap` live under `bar`. A grouped prop replaces
rather than merges, so a spread that carries `objects` needs
`objects={{ ...base.objects, lines: 2 }}` where two separate props used
to just sit next to each other.

#### Moving the scroll

There are two kinds of thing here, and they used to share one prop. A scroll
has exactly one standing rule — follow the end — and everything else is a
move. So the rule is a prop of its own, `stickToEnd`, the opening position is
`initialPosition` and says in its name that it applies once, the animation
length is `duration` because it was never about a position, and every move is
a command on the `ref`:

```tsx
const scroll = useRef<MorphScrollHandle>(null);

<MorphScroll ref={scroll} size={300}>
  {children}
</MorphScroll>;

scroll.current?.scrollTo(0);
scroll.current?.scrollTo("end", { duration: 0 });
```

Nothing can pull the scroll back any more: a prop that applies once cannot
argue with a command, and `stickToEnd` steps aside as soon as the reader
leaves the end. Unlike it, `scrollTo("end")` always runs.

`scrollPosition={10}` becomes `initialPosition={10}` when it was the opening
position, and a `scrollTo(10)` in an effect when it was driven by state — the
dependency array then says out loud what the prop used to do silently.

#### Classes and attributes

| 2.x                                     | 3.0                                                                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `.ms-arrow-box.active`                  | `.ms-arrow-box.ms-disabled` — **opposite meaning**: it marks the arrow with nowhere to go, and under `loop` there is always somewhere |
| `.ms-slider-element.active`             | `.ms-slider-item.ms-active`                                                                                                           |
| `.active` while dragging                | `.ms-grabbing`                                                                                                                        |
| `.hover` / `.leave` / `.remove`         | `.ms-hover` / `.ms-leave` / `.ms-remove`                                                                                              |
| `.ms-edge.top` / `.ms-arrow-box.bottom` | `.ms-edge.ms-top` / `.ms-arrow-box.ms-bottom`                                                                                         |
| arrows wrapped in `.ms-arrows`          | arrows are direct children of the root again                                                                                          |
| `[wrap-id=".$profile"]`                 | `[ms-wrap-id="profile"]` — the attribute carries your key, not React's path                                                           |
| `[data-direction]` on a bar             | `[ms-direction]`                                                                                                                      |
| `--edge-visibility`                     | `--ms-edge-visibility`                                                                                                                |
| `--content-visibility`                  | `--ms-content-visibility`                                                                                                             |

New: a scroll that is running marks its root with `ms-scrolling`, and a
scrollbar under `bar.showOnHover` carries `--ms-bar-visibility`.

#### Styling you now own

Three things no longer style themselves. Each needs a couple of lines to
look like it did in 2.x.

`bar.showOnHover` reports state instead of writing `opacity`:

```css
.ms-bar {
  opacity: var(--ms-bar-visibility, 1);
  transition: opacity 0.2s ease-in-out;
}
```

`edge` marks the edges instead of drawing a gradient:

```css
.ms-edge {
  opacity: var(--ms-edge-visibility);
  transition: opacity 0.2s ease-in-out;
}
.ms-edge.ms-top,
.ms-edge.ms-bottom {
  height: 40px;
  background: linear-gradient(#fff, transparent);
}
```

`arrows.size` sets the thickness of the `.ms-arrow-box` strip only; the icon
you pass decides its own size.

#### DOM structure

The component root now sets `position: relative` — arrows resolved against
whatever was positioned further up the page before, which is why they could
end up in the wrong place. Each arrow is a direct child of the root; the icon
sits in `.ms-arrow` inside each `.ms-arrow-box`, and an edge's content sits
in `.ms-edge-inner`. Those inner elements carry the rotation and mirroring,
so one icon and one gradient still serve all four sides — the slots
themselves are no longer transformed and can be positioned from CSS.

### Added

- **a gesture handed outward mid-move.** Passing it on was only ever done by a
  scroll with nothing to scroll at all; one that ran out of room _during_ the
  gesture kept it and sprang back instead, so the finger kept moving and
  nothing did. It now offers the gesture to whoever is outside the moment its
  own edge is reached, and hands over the speed with it, so a flick released
  after the handover coasts in the scroll that took it — which is what a
  native touch does in the same place.
- **`fromRight`** — the list begins at the right and runs leftwards. The first
  object stands there, a horizontal scroll opens there with its bar, and a
  vertical one lays its columns from the right. The objects themselves are
  left alone: it is about order, not about how a card looks inside. Positions
  are counted from the start of the list either way, so `scrollTo(0)` reaches
  the first object whichever way it runs. It is asked for rather than taken
  from the page — a page's direction is right until the widget reads the other
  way round from everything around it, and asking costs a style recalculation
  on a render that happens once a frame while scrolling.
- `loop` — the content runs in a circle: the same children repeat forever in
  both directions, with no first object and no last, and no seam to see. The
  strip does not grow, because a scroll cannot: browsers cut it off after tens
  of millions of pixels, and position and inertia lose their footing long
  before that. So the strip stays a fixed length — a few copies, as many as
  the window needs — and the circle is made by moving the position instead:
  the window is kept in the middle copy, and the moment it leaves, the
  position moves by exactly one period, where the content is the same. The
  wheel and inertia carry their own marks, so those move with it; otherwise
  they would pull the window straight back out.
  `direction="hybrid"` turns in both directions at once: the content repeats
  to the right and downward alike, the copies lie in a grid, and each axis is
  brought back to its own middle on its own.
  `objects.size: "auto"` turns too, only not at once: a period is the length
  of the content, and that keeps growing while the measurements come in.
  Until they are all in it scrolls as usual, and the circle closes by itself
  once there is nothing left to measure — so a long list pays for a full
  measuring pass before it turns. If something grows later, the position keeps
  its place within the turn rather than jumping back to the start of it.
  Nothing else is required: the
  circle places its copies by coordinate with or without `render.mode`, and
  with it they are mounted a window at a time as usual.
  The slider modes turn in a circle too: pages are counted within one turn,
  so the progress element shows as many dots as there really are rather than
  one set per copy, and they come back round to the first.
  Around it: `edge` stays lit on both sides, since there really is more
  content both ways; the progress element shows the position within one turn
  rather than within the strip, so it cycles instead of jumping, and it
  appears only when a turn is longer than the window — a strip that is always
  longer would otherwise always show one; dragging its thumb moves the content
  by that same turn, so it stays under the finger; `scrollTo` takes a number
  as a place within the turn and goes the short way round; and `stickToEnd` is
  refused, having no end to hold onto, and `controls.bar: true` is talked out
  of — the browser draws its own bar over the strip rather than the turn, and
  there is nothing to reshape it with. The list itself is
  repeated rather than referenced, so a few copies of every child are mounted
  at once — with `render.mode` only the ones in the window are, which is why
  a long list wants it.
  It replaces `controls.arrows.loop`, which only imitated this: at the end the
  arrow jumped back to the start, which is a jump and not a scroll, and only
  the arrows knew about it. The wheel, a drag and the keys ran into the same
  wall as before. Now the content itself is endless and every way of moving it
  sees the same thing.
- **the wheel turns a page in the slider modes.** One notch is one page, over
  the content and over the strip alike, so the gesture that moves a scroll
  moves a slider the same way. A trackpad sends dozens of events per flick and
  is held to one page for as long as that page is travelling.
- **at the end the wheel is handed outward, but not in the same instant.**
  While it is still being turned it stays with the scroll it started in — the
  way a native one keeps it. Without the delay the page below moved in the
  very frame the list ran out.
- **`controls.wheel.changeDirectionBtn` holds the wheel on the other axis**
  while a key is down, **Shift** by default — the key a browser already
  scrolls sideways with. A list of codes means any of them; `"+"` joins codes
  into one combination, so `["ShiftLeft+KeyX"]` waits for both. A modifier
  comes with the wheel event itself and works wherever the pointer is; any
  other key needs the scroll focused. It needs `changeDirection`, which in
  turn needs `direction="hybrid"` — one axis has nothing to switch to.
- **`onNavigate` reports `"wheel"`** for a notch that turned a page, next to
  `"arrows"`, `"bar"` and `"keys"`.
- **`scrollToObject` takes a pair of `align`**, one per axis, for
  `direction="hybrid"`: `["center", "end"]`.
- an empty `controls` — `[]` or `{}` — is taken at its word and says nothing
  about it. A scroll driven entirely through the `ref` is a thing people
  build, and the prop replacing the default is what makes it sayable.
- **an unnamed `objects.size` answers for the objects** rather than standing
  aside. Across the scroll an object takes the whole window, along it the size
  is its own: `direction="y"` is `["full", "auto"]`, `"x"` is
  `["auto", "full"]`, `"hybrid"` hands both to the objects, and a slider's
  page is the window on both sides. All of that can be counted, so `render`,
  `loop` and `trackVisibility` work with nothing named — before, the
  unnamed size meant "both sides are your CSS", which is the one pair nothing
  can count, and a first look at the library began with a message about
  something nobody had asked for. `lines` above one without a size is
  untouched: that is a grid whose track widths your CSS decides.
- **`objects.lines` is `1` in `direction="hybrid"`** unless it is raised.
  With both sides moving there is no window across to wrap against, so the
  count is the only thing that can end a line — and one line is a column of
  objects each its own width, which scrolls sideways as far as the widest of
  them. Written as `lines: 1` that already worked; left out it meant
  something else — every object in a single row — and had to be warned about.
- the instance number the console messages are signed with — the `n` in
  `[MS n]` — is put on the root as `morph-scroll="n"` once it is mounted, so
  the scroll a message is about can be found in the inspector. It is set
  after mounting rather than rendered into the markup, where it would not
  survive hydration.
- `edge` takes `{ element, size }`: the node is authored once, the way it
  looks along the top, and the library turns it onto the other three sides —
  the same bargain as the arrows, where one icon is drawn pointing right
  rather than four being drawn. The sideways slots have their sides swapped
  before the turn, so a gradient written across a wide strip lands correctly
  down a narrow one. `size` names the thickness of the strip the way
  `arrows.size` does — a height at the top and bottom, a width at the sides;
  without it the thickness is yours to write in CSS.
- `controls.keys` — the arrow keys move the scroll while it has
  focus. `mode: "step"` turns a page and reports through `onNavigate` as
  `"keys"`; `mode: "pan"` nudges by `step` pixels; `mode: "focus"` moves
  focus to the neighbouring object and the scroll follows it, picking the
  neighbour by geometry so a grid walks its row and drops to the next one
  and focus landing on the `.ms-object-box` itself, to style as one card.
  The object stops an `objects.gap` short of the edge rather than against it, and
  where the objects run out it is `wrapper.margin` that opens instead — out
  of the room the object leaves in the window, so one the size of the window
  lands exactly on the edge.
  Defaults to `"step"` in the slider modes and `"pan"` in `mode="scroll"`,
  takes only the keys of the scrolling axis in those two, and leaves the
  arrows alone inside a text field.
- `stickToEnd` sticks to the bottom by position instead of by the
  direction of the last movement. It followed new content only while a
  reading of "the user was going down" survived, and that reading is wiped
  `SCROLL_END_DELAY` after movement stops — so a slow drag upward, which is
  a drag with pauses in it, lost the guard and threw the reader back to the
  bottom the moment older messages loaded. A fast drag kept it and behaved.
  Now it asks whether the scroll was at the bottom when the content changed,
  which no pause can affect; the scroll's own animation frames no longer
  count as the user leaving.
- `stickToEnd` also takes a pair. In `direction="hybrid"` the axes may want
  different things: `[true, false]` follows the right edge as the content
  grows and leaves the bottom where the reader left it.
- `onNavigate` — one event per page turn, with `reason` (`"arrows"` / `"bar"`
  / `"keys"` / `"scroll"`, or your own from a `ref` command), `axis`, `from`
  and `to`. A turn that was asked for reports at the asking, one event per
  press; a page reached without asking reports on the settle.
  `onScrollPosition` reports continuous movement, so a sound or a haptic hangs
  off `onNavigate` without firing per frame — or per page flown past on the way.
- `ref` with `scrollTo(target, { duration })`, plus `step(side, { reason })`,
  `pan({ x, y }, { reason })` and `moveFocus(side, { reason })` — the moves
  the library makes for its own triggers, named so anything else can make
  them too. `reason` takes any
  string and comes back out of `onNavigate` unchanged, which is how a
  gamepad, a remote or your own hotkeys reach the scroll without the library
  growing a driver for each of them.
- `controls.bar` accepts an object with everything about the
  scrollbar in it. `edgeGap` is new: the distance from the side the bar sits
  on, negative pushes it past the edge.
- Public types: `MorphScrollProps`, `ResizeTrackerProps`,
  `IntersectionTrackerProps`, `MorphScrollHandle`, `ScrollTarget`,
  `ControlName`, `ControlsConfig`, `WheelConfig`,
  `KeysConfig`, `BarConfig`, `ArrowsConfig`, `ObjectsConfig`,
  `WrapperConfig`, `EmptyObjectsConfig`, `NavigateEvent`, `NavigateReason`,
  `Pair`.
- `Pair<T>` is the one way an axis pair is written. `Vec2` is
  `Pair<number>`, and the loose `boolean[]` / `(number | "full")[]` forms
  are gone — an axis pair no longer accepts an array of any length, so
  `wrapperMinSize={[1, 2, 3, 4]}` stops compiling.
- `ControlsConfig` is written out instead of being subtracted from
  the prop with `Exclude<>`, so its shape is readable and its halves have
  names.
- `controls` shorthand.
- `ms-scrolling` on the root while a scroll is running.

- **`ref.scrollToObject(target, options)`** — bring one object into view.
  A place in the list is the one a caller can name: with `render` the object
  is not in the document, and with `objects.size: "auto"` only the library
  knows where it landed. `target` is a position in the list, a child's `key`,
  or the name of a **group**, which a child names on itself:
  `ms-group="news"`. `align` says where in the window it lands.
- **the position survives content arriving above it.** A browser anchors its
  own scrolling; here the objects are placed by coordinate and have none, so
  loading older messages pushed the reader down by exactly their height. The
  object under the top edge is now kept there, whatever happens to the list
  around it. There is no prop: the alternative is not a behaviour anybody
  wants, and `stickToEnd` composes with it — at the end you follow the end,
  in the middle you stay put.
- **`onScrollPosition` also reports how far each axis can go.** A third
  argument, `max`, which turns the callback into a "load more" signal without
  a prop for it: the distance to the end is a subtraction, and nothing outside
  the component has to know the length of the content — with `render` or a
  measured size, nothing outside _can_ know it.
- **right-to-left pages no longer invert the arithmetic.** A scrolling box
  counts `scrollLeft` from whichever side its own `direction` says, and on an
  `rtl` page that side is the right, with the numbers running negative. Every
  sum here counts in pixels from the left, so the origin is pinned to the
  left and the page's own direction is handed back to the content. Mirroring
  the visual order is a separate matter and is not done.
- **`prefers-reduced-motion` is respected.** Every move the library makes on
  its own — a page turn, a slider settling, the coast after a flick — arrives
  at once instead of animating. A drag still follows the finger: that is not
  animation.
- **the keys work without being switched on.** The scrolling box is a tab
  stop, and a native one answers the arrows as soon as it has focus. Here you
  had to know to ask, so a keyboard reached the list and could not move it.
  `controls.keys` now defaults to on beside the wheel.
- **the custom bar says what it is.** `role="scrollbar"` with its orientation
  and its position along the track, so a screen reader announces a bar rather
  than an unnamed box.
- **list markup once only a window of the objects is drawn.** With `render`
  the document holds a dozen of them, and a screen reader would announce a
  list of a dozen with no way to tell where in the real list you are; the
  wrapper is marked as a list and each object numbered against the real total.
  It follows the window rather than a prop of its own — a slider is never
  called a list, since its dots already say where you are.
- **a right-to-left page turns the list around.** A vertical grid lays its
  columns from the right and its scrollbar stands on the left, which is where
  a browser puts its own; a horizontal one starts at the right and runs
  leftwards. The count still runs from the left of the markup, which is where
  the geometry is — it shows only if you read `scrollLeft` yourself, where the
  start of a right-to-left list is its largest value rather than zero.
- **a nested scroll with nothing to scroll passes the gesture outward.** A
  short list inside a long one used to swallow the drag whole: the finger
  rested on it and nothing moved anywhere.

### Changed

- messages about a combination that cannot work are **warnings**, not errors,
  and they are short: what does not go with what, and what to do instead. Each
  is prefixed `[MS n]` so it stands out in a busy console, `n` telling one
  scroll on the page from another. A missing `size` is still an error — there
  is nothing to build without it.
- **what tells `mode="slider"` from `mode="sliderMenu"` is the gesture the
  strip answers.** The slider's strip is a handle: it is dragged along, and a
  press on it does nothing. The menu's is pressed, and an element turns to its
  page. They used to be a menu and a menu that also dragged, and the two
  promises collided on the same element — the cursor could only say one of
  them. `controls.bar` takes an array in both, so the same dots serve either.
- a group is an attribute on the child — `ms-group="news"` — read straight off
  the element, rather than a name packed into its `key`. The key says which
  object this is; a second meaning in the same string breaks on every key that
  has a bracket of its own, and the child never has to pass the attribute
  anywhere for it to be read.
- `objects.groups` is gone. Holding a group's heading against the edge sounded
  useful and was not: the held object climbed over `edge` with its own
  `z-index`, and scrolled past anyway. Marking out the first object of a group
  is a few lines of CSS in the app that knows what a group means. The groups
  stay — `scrollToObject` reads them, and needs nothing switched on.
- `scrollToObject` counts places in the list **from one**: the tenth object is
  `10`. Asking for the tenth and landing on the eleventh reads as a bug every
  time, whatever the documentation says.
- a side left out of an `objects.size` pair is the same as `"auto"`:
  `[100, undefined]` is a hundred across with the content deciding along.
- `objects.layout` is gone; the sizes say it on their own, which is what they
  did before it existed. Four names that mostly changed nothing — a grid was
  already a grid once both sides were numbers — and the one thing naming it
  bought, leaving out the side it measures, cost more to explain than
  `[90, "auto"]` costs to write.
- `objects.size: "none"` is gone too. Leaving the side out means the same
  thing, and in a pair it can now simply be left out: `[100, undefined]`. Two
  ways of saying one thing had to be told apart every time they were read.
- `objects.semantics` is gone, and the list markup follows the window instead.
  A window is what hides the length of the list from a screen reader, so a
  window is what puts it back — asking permission to repair what the
  optimisation broke was the wrong shape. Sliders are still never called
  lists: their dots already say where you are.
- `arrows.reserveSpace` is off by default, where `contentReduce` was on. The
  arrows lie over the content until you ask for the strip, so the setting
  turns something on instead of cancelling it. A 2.x scroll that relied on
  the old default needs `reserveSpace: true` to look the same.
- `objects.size` takes `"auto"`: objects keep the size they came with, and
  the library measures it. Which side is handed over decides the layout —
  along the scroll it is a masonry (`[90, "auto"]`: fixed columns, each
  object into the shortest one, so the bottom stays even); across it, or on
  both sides, a flow, where objects follow one another with the same gap
  between them and a line ends when the room across runs out — or sooner,
  when `lines` says it is full. `"auto"` on its own is the short way of
  saying it about both sides.

  `align` lines the rows up against the widest one — that row is the width of
  the content and has nowhere to move, while the rest close the gap beside
  them. Where the block itself sits in the window is a different question,
  and `wrapper.align` answers it. Nothing moves until every object has been
  measured.

  A line is as thick as the thickest object in it, and when that thickness is
  the objects' own the shorter ones do not hang under it: each rises into the
  room above it on its own, the order staying line by line, and stops a gap
  short of whatever it comes near — sideways as well as head on, since
  keeping objects of different lines apart used to be the line's job.

  `objects.order` works for `"auto"` the same way it works for a known size:
  it chooses the order, not the layout, and the words mean what they say on
  both axes — `"row"` fills a row and moves down, `"column"` fills a column
  and moves right. One of the two is what the list already does (a vertical
  scroll lays rows, a horizontal one lays columns) and the other transposes
  it: the first line then takes the first `ceil(n / lines)` objects, and a
  masonry stops looking for the shortest column, trading an even edge for
  reading straight through. The count is by number and never by size, so
  nothing jumps as the objects are measured. Transposing needs lines to
  count: a masonry always has them, a flow when `lines` names them. Without
  them the request is not carried out, and it is reported when you wrote the
  value yourself.

  One observer per scroll, not one per object, and an object is watched while
  it is on screen — a picture arriving late moves its neighbours instead of
  leaving the layout wrong. Sizes are remembered by the child's `key`, so
  they survive virtualization; not-yet-measured objects are drawn a batch at
  a time, so five hundred cards do not arrive in one frame. `render` works on
  top of all of it — once the sizes are known there is nothing left to guess.
  Pages need one size for all, so `"auto"` is for `mode="scroll"`.

- `onNavigate` reports a page turn when it is asked for, not when the ride
  ends. Three quick presses of an arrow share one ride and used to arrive as
  one event; now they arrive as three, and a drag along the slider reports
  every item it passes. A page reached without asking still reports on the
  settle, as `"scroll"`. An arrow pressed again mid-flight now counts its step
  from where the scroll is heading, so a burst of presses turns a page each
  instead of standing still.
- `controls.drag` drags from buttons and links with a mouse too.
  It stays a click below 2px of movement, and the native drag of links and
  images is suppressed while the gesture runs. Text fields and anything
  carrying its own drag are still left alone.
- The bundle is compiled to ES2020 instead of ES5 — Chrome 80, Safari 14,
  Firefox 74, Edge 80 and up. Downlevelling cost an eighth of the bundle in
  helper functions: 16.0 kB gzipped now against 18.2 kB. An app that targets
  older browsers still gets them: bundlers apply their own target to the
  whole bundle.
- The published types are generated from source, so they cannot drift from
  the implementation.
- `children` is optional on all three components.
- A 2-tuple spacing value is documented as `[x, y]`, which is what it always
  was.

<h2></h2>

- `objects.direction` is **`objects.order`** and `render.stopLoadOnScroll` is
  **`render.deferLoadOnScroll`**; both are in the migration table above.
  `direction` sat next to the top-level `direction` and meant something else
  entirely — one picks the axis the scroll runs along, the other the order the
  list runs through the lines. "Stop" read as "switch loading off", where the
  loading is only put off until the scroll settles.

- the keys of objects that have left the list are forgotten. `"lazy"` never
  removes what it has shown, which is the point, but it was keeping the names
  of objects that no longer exist, and on a long-lived list with a lot of
  turnover that set grew without a bound.

### Fixed

- **an arrow could jump two pages back.** Where the content does not divide
  into whole windows the position rests against the end rather than on a page,
  and the page under it was counted downwards — so a step back skipped the
  page it was standing past. The count now rounds toward the step: forward
  goes to the station ahead, back to the one behind, and neither skips.
- **a right-to-left list drew nothing where the strip was wide.** The window
  was asked for by the position as the markup counts it, while the objects lie
  mirrored — so the question landed on the other side of the strip and came
  back empty. The question is mirrored now, and per copy: a copy shifts the
  objects before the mirroring, not after.
- **a right-to-left list drew nothing at all under `loop`.** The copy's offset
  is added before the mirroring, and the mirroring measured one copy rather
  than the whole strip — so every copy but the first landed far off to the
  left and the window came up empty.
- **nothing was drawn at all where a size could not be counted.** Every
  feature that places objects itself — the window, visibility tracking, the
  circle, a held heading — works by counting their size, and the grid that
  `objects.lines` lays without one has track widths only CSS knows; the
  objects were placed by coordinates that did not exist, and the result was an
  empty box. The trick is given up now instead of the content: the objects
  keep their CSS layout, every one of them stays mounted, and one message
  names exactly what was switched off.
- **turning the reading around on a live scroll left the reader at the other
  end.** The position in the markup stayed where it was while its meaning
  flipped, so someone reading the start of the list ended up at its end, and
  the progress mark jumped along with it. The place in the list is kept now,
  which is the thing being read; the mark follows, because the page it shows
  is computed with the reading side that is current rather than the one that
  was captured.
- **a slider's page strip ran the opposite way to its list.** The dots were
  laid left to right whatever the list did, so the first page's dot sat at the
  far end from the first card and the mark looked wrong the moment the scroll
  opened. The strip runs with the list now, and the aim along it is read from
  the same end; the order behind it is unchanged — what turned around is the
  showing, not the counting.
- **the slider bar aimed at one page and lit another when the list runs from
  the right.** The aim was taken as a page of the markup while the mark was
  read as a page of the list — the content went where it was asked to and a
  different dot came on. The bar counts the list now, the same as the arrows,
  the dots and the snap, so a drag out and back along it returns exactly where
  it started.
- **the slider counted its pages on the wrong grid when the list runs from the
  right.** Pages are anchored at the start, and a mirrored list starts where
  the markup ends — off the markup's grid the two never line up, so a step out
  and back landed a fraction of a page short and the first card came back
  clipped. The arrows, the snap after a drag, the dots and the mark on the
  active one all count in the list's own coordinates now.
- **the bar of a list running from the right stood in the wrong place.** It
  was placed by how much of the markup had gone by, and a mirrored list counts
  its own progress from the other end — so at the start of the list the thumb
  sat short of the right edge instead of against it. It reads the list now,
  and travels the track the way the reading goes.
- **`objects.order: "column"` was not turned around at all.** A column flow
  advances its columns sideways, and only the row flow was being reversed — so
  a list asked to run from the right ran the usual way, and its opening landed
  on the tail. The cross direction of a column flow is a reversed wrap.
- **a list running from the right opened on the end of itself.** The opening
  position was set before the sizes were known, and under `loop` the circle's
  own opening — the start of the middle copy — is measured from the left,
  which is the wrong end of a mirrored list. Both wait for the sizes now and
  aim at the same place `scrollTo(0)` does.
- `scrollToObject` placed the object by the markup rather than by the list, so
  every `align` was measured from the wrong side of a mirrored list, and the
  space it left at the edge came from nowhere in particular — sometimes
  `objects.gap` where the objects had run out, sometimes nothing at all where
  a neighbour stood. The space is now the one that is really in that place:
  the gap against a neighbour, `wrapper.margin` past the outermost object.
  So the ends agree with themselves — `scrollToObject(1, { align: "start" })`
  arrives where `scrollTo(0)` does — and `moveFocus`, which brings an object
  to an edge for the arrow keys, follows the same rule from the same place in
  the code. An object larger than the window showed its start for every
  `align`; `"end"` now shows its end.
- the published build used the automatic JSX runtime, which imports
  `react/jsx-runtime` — an entry point React did not have before 16.14. The
  package promised to work from 16.8 and could not be imported at all there.
  It is built with the classic transform now, for about a hundred bytes.
- **`render.trackVisibility` is a prop of its own**, `trackVisibility`, and
  `render.mode` is required again. Reporting how much of an object shows
  drops nothing and defers nothing — it does not even read `render.rootMargin`,
  since the ratio is counted against the window itself. Living inside `render`
  it had forced `mode` to become optional, so `render={{ trackVisibility: true }}`
  read as a drawing strategy that draws everything. The two questions have two
  props now: `render="virtual" trackVisibility` says both in fewer words than
  the object form said one.
- **`objects.size` no longer takes `null` for a side.** It read as "I do not
  know this one", and what it did was decline to measure — which handed the
  layout nowhere, since the wrapper's own display and direction are the
  library's either way, and only switched off `render`, `loop` and
  `trackVisibility`. What the library measures is your CSS in both cases;
  `"auto"` is the one that takes it into account. A side left out of a pair
  now means `"auto"`, so `[100, undefined]` is a hundred across with the
  content deciding along.
- **`fallback` takes `{ loading, empty }`**, and `objects.empty.fallback` is
  gone. Both were a node for an object that is not showing, in two places
  with a rule about which one won; the occasions are told apart by name now
  instead. A node on its own still stands in for both, and `empty` is a
  refinement rather than a separate set — leaving it out is not turning it
  off.
- `objects.size: "full"` was made smaller by `wrapper.margin` on both sides,
  where only the side across the scroll loses that room — along it the margin
  adds length to travel rather than taking it away. An object came out
  narrower than the window, so a slider's page no longer matched a page of
  scrolling and the strip of dots disappeared. Nothing is taken away under
  `direction="hybrid"`, where both sides move.
- **`objects.empty: "clear"` looped forever.** Clearing takes an empty object
  out of the list, and the sweep that forgets the keys of departed objects
  read that same list — so it took the key back out of the set that was
  holding the object away, the object returned, turned out to be empty again,
  and left again: about a hundred and fifty remounts a second. An object meant
  to arrive with its own timer never arrived, since it was unmounted long
  before the timer could fire. The sweep now reads the keys the parent gave.
- an object box kept the place the flow gave it when `trackVisibility` was
  switched on over a live scroll: the wrapper went over to coordinates and the
  boxes stayed in the flow, one to a line. The list of what the boxes are
  built from named the four things coordinates are decided by rather than the
  decision itself, and a fifth would have been missed the same way.
- `objects.size: "full"` took the whole window and paid no attention to
  `wrapper.margin`, though the objects live inside those margins: the object
  came out wider than the room it had by exactly them, so a vertical list
  scrolled sideways by 24 pixels and a slider's pages drifted from the window
  by the same. It is all the room an object has now — the scroll less the
  margins.
- `objects.order` and the grid that `objects.lines` lays without a size read
  each other wrong. The order was mixed with the axis, so `"row"` and
  `"column"` traded places on a horizontal scroll; and the tracks were always
  counted across the scroll, so the transposed order left the grid nothing to
  end a line with and the whole list went into one. Each word now means what
  it says on either axis — `"row"` fills a row and moves down — and the tracks
  are counted on the side the filling crosses.
- `objects.lines` grew the list sideways instead of limiting it when the side
  across was the objects' own. With a size named in numbers the count has
  always been a ceiling — ask for eight columns where three fit and you get
  three — but with `objects.size: "auto"` it replaced the room check outright,
  so eight stood eight: the content ran past the window across, and a
  vertical scroll started moving sideways. A line now ends at whichever comes
  first, the count or the room. `direction="hybrid"` is the exception it
  always was — with both sides moving there is no room to run out of, and the
  count is the only thing that can end a line.
- `moveFocus` read what stands beyond an object off the boxes next to it, and
  under `render` only a part of the list is in the document — so the first box
  drawn was taken for the first object there is, and got the wrapper's margin
  where a gap belonged.
- `objects.lines` was ignored where no size was named and CSS decided one.
  The count is the one thing that can end a line when the width is not ours to
  know, and it was exactly there that it was dropped — a list asked for three
  columns stood in one. Unsized lines are laid as a grid now, tracks counted
  rather than measured.
- `loop` built the circle before the content had been measured. A period is
  the length of one copy plus the gap, and with nothing measured yet that came
  out as the gap alone — so the strip needed as many copies as gaps fit in the
  window, and a grid of hundreds of them was mounted for one frame and taken
  apart again. Measured sizes were already waited for under `objects.size:
"auto"`; the wait now covers every size, since a length of zero has nothing
  to repeat whatever asked for it.
- a handle kept from mount stopped working once sizes were measured. The
  handle was rebuilt whenever the sizes changed, and anyone holding the earlier
  one — a variable, a child component — held a copy that still believed there
  was nothing to scroll, so every target clamped to where the scroll already
  was and each call did nothing at all, silently. The handle is now one object
  for the life of the scroll and reads the current commands when called.
- the wrap blinked. The position moving by a period is invisible, but the
  copies were separate subtrees with keys of their own, so crossing into the
  next one replaced every mounted object — the same content, rebuilt from
  scratch. The copies now move along with the position instead: the object
  under the window stays the very same node, and React no longer notices the
  wrap either. Their move lands a render later than the position does, so for
  that one frame the wrapper carries it — put there by hand and taken off by
  hand once the copies have it, since React compares against what it rendered
  itself and would never have known to clear it. And because reseating a copy
  is bookkeeping rather than motion, any `transition` on the object boxes is
  held off for that one frame: left alone it would animate the reseat across a
  whole turn, and the objects would drift away and come slowly back.
- stepping a page under `loop` did not come back. Pages were measured by the
  window, and a turn is rarely a whole number of windows: past the last page
  the turn ended somewhere in the middle of it, and after the wrap the grid
  started over with an offset — a step forward and a step back landed
  somewhere else. Pages now divide the turn evenly, none of them longer than
  the window, so nothing is skipped and the arrows, the snap, the aim and the
  dots all count the same pages.
- an arrow could stall on a page boundary. A turn divides into whole pages but
  not into whole pixels, so the step comes out fractional and the position
  lands a hair short of the line; that was enough for the page count to read
  the one before, and a step forward returned where it started while a step
  back skipped one. Page boundaries are landed on as whole pixels now, and a
  position within a hair of one counts as being on it.
- the slider read its axis from the bar's place in the list rather than from
  the bar itself. With `direction="hybrid"` there are two of them, but either
  can go missing — when there is nothing to scroll along its side, say — and
  the remaining one then took the absent one's place: a horizontal bar
  followed the vertical axis and never answered its own.
- dragging along the slider bar stopped at the ends. In a circle there are no
  ends: past the last page comes the first, so the aim wraps instead of
  stopping, and goes there the short way round.
- the slider could mark two pages active at once. Its cache is rebuilt when the
  number of pages changes — with a measured size that happens as the
  measurements come in — and rebuilding reset the bookkeeping without taking
  the class off the page that had it. It is taken off all of them now, and the
  cache is rebuilt when the old nodes leave the document too: React could
  replace them while the count stayed the same, and the mark went to nodes that
  were no longer there.

- Two scrolls on one page no longer interfere. Scheduled work, gesture
  state, rAF schedulers and the overscroll loop were module-level, so a
  second instance took over the first one's: `isScrolling` stuck on `true`,
  loaded keys not updating, a scrollbar never hiding, a drag cancelled
  mid-gesture, and a second scroll travelling the wrong distance.
- Gestures track `pointerId`. Two fingers on two lists no longer fight, and
  a stray pointer no longer scrolls a list nobody is touching.
- The document cursor lock is reference counted, so unmounting mid-drag no
  longer leaves `cursor: grabbing` on the page forever.
- `controls={{ drag: true, bar: true }}` drags the content again;
  only the native scrollbar itself is excluded.
- `objects.size="firstChild"` with `render` renders at all.
- A scroll inside a scroll no longer moves both at once.
- The rubber band engages at the far edge when the DOM stops short of the
  computed maximum.
- `render.rootMargin` sides are correct on the horizontal axis.
- The wheel no longer takes focus away from an input.
- `onScrollingChange` fires once per scroll, not once per scroll event.
- The wheel over a custom scrollbar follows the current scroll range.
- `render="lazy"` paints the visible items on the first render.
- Server rendering hydrates without an attribute mismatch.
- The wait for scrollable content is bounded instead of spinning forever.
- `console.error` survives the production build.
- An element passed inside a prop — a thumb, an arrow icon — used to be
  frozen at whatever it was on the first render. Elements are hashed by
  content now, so a changed one updates while an inline one still costs
  nothing.
- The horizontal scrollbar named no vertical side and relied on its static
  position.
- A running scroll animation re-aims when its target moves. A chat that
  received a second batch of messages while travelling to the end of the
  first one stopped short of the bottom: the animation lock dropped the new
  request instead of retargeting.
- Both axes animate at once in `direction="hybrid"`; the frame queue keyed
  them together, so only the last of the two requests arrived.
- The wheel over a scrollbar no longer moves the page underneath as well.
- `pan` with `duration: 0` moves in the same frame. It travelled through the
  animation lock and arrived a frame late, so a gamepad stick — which sends
  one every frame — jerked in place instead of moving.
- A position asked for before the content was measured lands. With
  `size="auto"` or `objects.size="firstChild"` the scrollable range is zero for
  the first few frames, so the target was clipped to zero and both
  `initialPosition` and a `scrollTo` from a mount effect did nothing. They now
  wait for a range that can hold them.
- A `gap` given as a pair reached the axes swapped everywhere outside the
  layout itself: a page step along x took the vertical gap and a step along
  y the horizontal one, so the arrows, the keys, a drag along the slider and
  the page numbers in `onNavigate` all counted a step of the wrong length.
  A single number was never affected.
- A slider counted its pages against a viewport of zero before it was
  measured, so `size="auto"` asked for an endless list of dots and threw.
- An axis left empty in a size pair means what `"none"` means. A computed
  `objects.size={[width, tall ? 100 : undefined]}` fell through the check
  that looks for the word, took the general path and lost the axis that was
  given: `[100, undefined]` came out three hundred wide.
- A drag along the slider bar aims at the element under the pointer instead
  of counting how far the pointer travelled. Steps used to land away from
  the element boundaries, a pointer coming back from outside the bar moved
  the scroll straight away, and the flight itself was shorter than a frame —
  so the same drag looked like a scroll one time and a jump the next.

- **the wheel measured in the wrong unit.** A wheel event reports its
  distance in pixels, lines or pages, and which one is the browser's
  business: Chrome and Safari send pixels, Firefox on the desktop sends
  lines, where one notch is `deltaY: 3`. Nothing converted them, so the same
  notch moved a hundred pixels in one browser and three in another — in
  Firefox the scroll barely answered the wheel at all.
- **a sideways gesture did nothing.** Only `deltaY` was read, so a two-finger
  swipe across a trackpad — the gesture a horizontal list is made for — moved
  nothing. A horizontal list now takes the sideways delta when there is one
  and keeps falling back to the vertical wheel, which is the only thing a
  mouse can give it; `direction="hybrid"` takes both at once.
- **a slider menu jumped to the wrong place when the objects had a gap.** The
  menu stepped by the window while every other page calculation in the
  library steps by the window plus the gap. The two drifted apart by one gap
  per page, so the third dot landed some fifty pixels short. Both now ask the
  same function.
- **a slider dot clicked in the opening frame did nothing.** Until the first
  frame was over, a move was placed rather than animated — a rule meant for
  the opening position, which every other move was quietly following too.
  It now applies where it belongs: when there is genuinely nowhere to scroll
  yet.
- **`loop` and `stickToEnd` fought instead of one giving way.** The pair was
  documented as refused and complained about in the console, and then ran
  anyway, driving the window to the end of the strip of copies. The refusal
  is now carried out.
- **naming a bar turned the wheel off.** `controls` replaced the default
  instead of adding to it, so `{ bar: <Thumb /> }` — the first thing anyone
  writes — produced a scroll that only its own thumb could move. What you
  write is now added to the default; `{ wheel: false }` still takes it away.
- **`controls={{ bar: true }}` could not scroll.** The browser's own bar needs
  overflow to exist at all, and the overflow was switched on only for the
  wheel and the drag, so asking for the native bar alone produced a box that
  showed nothing and moved nowhere.
- **diagnostics repeated on every render.** Rendering runs per frame while
  scrolling, so a mismatched pair of props filled the console at sixty
  messages a second and buried the message it was trying to deliver. Each one
  is now said once per scroll.
- **a two-axis flick only travelled on one axis.** Both axes handed their
  frame job to the same scheduler under one key, and a scheduler keeps one job
  per key, so the second axis erased the first. In `direction="hybrid"` a
  diagonal flick lost its horizontal half.
- **an object less than a twentieth visible was not drawn.** The share of an
  object in view was rounded to a tenth for the CSS variable, and the same
  rounded number decided whether to draw it at all — so a sliver at the edge
  of the window rounded to nothing and left a blank strip. The decision now
  uses the true share; the rounding stayed with the variable.
- **the trackers rebuilt their observer on every render.** `ResizeTracker` and
  `IntersectionTracker` kept the callback and the threshold in the dependency
  list, so a callback written straight into the props — which is how they are
  written — tore down the observer and built a new one every time the parent
  rendered. Both now hold the callback through a ref and compare values by
  content, the way `MorphScroll` already did.
- `EdgeConfig` was missing from the package exports, and a pair like
  `[100, undefined]` was documented as meaning `"none"` but did not compile.

- **a list inside a page was a trap.** Once it reached its end the wheel went
  nowhere: the inner list would not move and neither would the page under it,
  because the event was stopped whether or not it had been used. It is now
  stopped only when the scroll actually took the movement — at the edge it
  hands the wheel outward, the way a native one does.
- **a drag inside a nested list moved both.** The gesture bubbled, so the outer
  scroll started one of its own and the two travelled together. The innermost
  list under the pointer now claims it. Elements with a drag of their own are
  untouched, which is what keeps `autoScrollOnDrag` working.
- **a slider dot did nothing in `mode="slider"`.** Dots look like buttons in
  both modes and answered in only one; in the other the bar had to be dragged
  and a plain tap snapped back where it started. A tap now turns to that page
  in both, and a drag along the bar still pages as it goes.
- **`onScrollPosition` reported a maximum the scroll could not reach.** It came
  from the props, and the props and the element disagree on fractional sizes or
  when CSS has squeezed the content — so a comparison against the end never
  came true. It is read from the element now.

### Faster

Measured over thirty scroll frames in jsdom, so the absolute numbers are
inflated and the scaling is the point.

| what                                    | before  | after   |
| --------------------------------------- | ------- | ------- |
| `render="virtual"`, 10 000 objects      | 1.25 ms | 0.38 ms |
| `render="virtual"`, 50 000 objects      | ~6 ms   | 0.23 ms |
| a list with nothing derived from scroll | 60.3 ms | 0.03 ms |

- **a scroll frame that changes nothing no longer renders.** Rendering per
  frame is worth it because the bar, the edges, the arrows and virtualising
  all follow the position — but a list with none of them was walking every
  child to produce the same tree it already had.
- **virtual rendering asks only the objects that can be in view.** It asked
  all of them, one visibility check each, of which a couple of dozen mattered.
  For a uniform grid the position of an object is arithmetic on its number, so
  the window is worked out directly; for a measured layout the packer hands
  back its objects ordered by where they begin, and a binary search finds the
  first that can reach the window. A transposed order strides instead of
  running, `direction="hybrid"` windows both axes, and a circle asks the same
  question once per copy. It is a pre-filter and nothing more — the exact check
  still decides — and `"lazy"` keeps the full pass, since it has to hold
  everything it has ever shown. A browser test compares the two, layout by
  layout: what the window draws is what a full pass would have drawn.
- **the key list is joined once per change instead of four times per frame.**
