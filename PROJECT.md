# morphing-scroll — project context and decision log

## nexus-dom renderer

The React `morphing-scroll` implementation stays unchanged during this port.
Adapt its existing mechanics in `morphing-scroll-nexus-dom`; do not recreate
features independently or make a new framework a prerequisite. Keep reactive
render state in the component store and commit related derived values together.
Keep DOM nodes, observers, timers, and animation handles in owned runtime refs
with cleanup. Reuse the existing scroll helpers directly where their contracts
fit. The `resume-page-nexus-dom` experiment is a reference for Nexus store and
lifecycle patterns, not a prerequisite host migration. Any proposed general
framework API needs evidence from repeated integration needs later.

Content drag now uses the existing `createPointerRuntime` through a lazy
`store.refs` cell. The store mount owns its cleanup; the shared scroll writer
coalesces pointer moves into one DOM write per frame and flushes on release.
This established the ownership boundary for adapting the original gesture
helper. The first adapter now invokes `handleMouseOrTouch` for touch content drag in
scroll and slider modes. Its tasks, RAF scheduler, mutable refs, and cleanup
belong to the Nexus store; measured scroll bounds determine `touch-action` in
the same render state update as position and edges. The handler supplies
momentum and edge return in scroll mode and page settling in object and
viewport sliders without copying its mechanics. Basic touch drag on slider
markers and a right-origin thumb is browser checked. Advanced bar gestures,
nested pointer handoff, and full gesture ownership are still open.

The new renderer is being developed as the separate
`morphing-scroll-nexus-dom` package in the directory of the same name.
Keeping it in this repository lets both packages share scroll mechanics
without copying code or publishing a third core package. The React package
keeps its existing API and release line while the new renderer is tested.

The local `nexus-dom` 1.0.2 build resolves the first integration blocker:
a `store()` descriptor created inside a component isolates instances, retains
state across tracked parent updates, and runs its cleanup when the component
is removed. Remounting creates fresh state. The new package uses a local
`file:` dependency until that version is published.

The first `MorphScroll` slice now renders fixed-size objects on one axis,
using the shared `placeUniformObjects` helper. Its local store retains
position across a tracked parent update. Unit tests cover layout, isolation
and restoration; a Chromium test checks actual geometry and wheel scrolling.
This is deliberately a narrow API while the remaining measured layouts,
controls, and gesture handling are ported. Fixed-size virtual rendering keeps
visible indices in the local store and uses `$.visible.each` to retain
overlapping rows as the window moves; Chromium verifies DOM identity.
`ResizeTracker` and
`IntersectionTracker` have also been ported with owner-based observer cleanup.

The 0.1.0 package is staged for release with ESM/CJS bundles, declarations,
tarball installation checks, README, migration notes, and a changelog. It
accepts either static JSX children or an `items` live binding with
`renderItem`; keyed items retain DOM identity through updates and virtual
window changes. A standalone Nexus DOM playground in the package covers those
paths, horizontal wheel input, trackers, responsive `size="auto"`, cross-axis
`"full"` sizing, and naturally sized objects in normal flow. Chromium checks
layout, resize, list edits, DOM retention, and narrow-screen overflow.
`nexus-dom` is a required peer dependency and is external to
both bundles. The development package resolves it from the sibling local
repository, while the staged publish manifest contains only the peer range
`^1.0.2`. The development package remains private in this repository, while
`package-prepare` stages a public manifest without local dependencies. Once
the 0.1 API is approved, `npm run release:publish` checks it and publishes
`./publish`; this command has not been run. This preview is not feature parity
with 3.x.
The new package's `PARITY.md` records each public 3.x capability and its
remaining implementation work.

`resume-page-nexus-dom` exists as a sibling personal project but still imports
React and `morphing-scroll`. Its scroll usage is a practical parity target:

| Host use | Required next capability |
| --- | --- |
| Page and mobile menu | Pull-to-refresh overscroll; natural-height scroll, custom thumb, native touch and keyboard input, and scrolling activity are available |
| Experience rail | Drag momentum and nested pointer gesture handoff; object-page markers, visibility, edge signals, wheel handoff, `"firstChild"` sizing, and centering are available |
| Open-source slider | Drag momentum and nested gesture handoff; mouse drag, viewport pages, `sliderMenu`, marker bar, and custom arrows are available |
| Canvas and header | `ResizeTracker` and `IntersectionTracker` (ported) |

The native flow path covers natural-height content. Static JSX now supports
`"firstChild"` dimensions: a `ResizeObserver` watches the first child and
the same cell size is applied to every object. The first object-page slice
uses the shared `createObjectPageLayout` model in `mode="slider"` with an
optional center alignment and built-in arrow buttons. Browser tests follow
every object stop, step by keyboard, and retain the logical page through a
responsive width change; a vertical case covers page alignment and keyboard
navigation on the other axis. This path is not yet virtualized or available for
live items. Static JSX now also uses a sparse measured one-axis layout for
virtual natural-size objects; later rows shift when an observed child grows.
Measured lazy lists preserve the visible position when an earlier mounted
object grows.
Keyed measured lists also retain their sizes and DOM identity through reorder;
a store-driven height change above the viewport preserves the visible position.
The remaining pointer runtime still needs browser behavior tests.
Custom controls should read one shared scroll model and issue commands to it,
so page, bar, arrow, and gesture paths cannot disagree about the active stop.
The viewport-page `sliderMenu` slice now uses that model for marker clicks,
arrows, and keys. One JSX marker is required per slide; `aria-current="page"`
tracks the active stop. Its cell size follows the viewport and a resize keeps
the logical page. Scroll mode now supports a custom draggable thumb, while
object sliders accept one marker per page. Drag momentum and nested pointer gesture
handoff are pending. Mouse and
pen drag settle through the page model. One supplied right-facing arrow
element can be rendered at each end with the appropriate orientation.
`trackVisibility` writes a visible fraction to each object's CSS variable;
`edge` exposes before/after visibility on overlay elements for site styling.

The integration exposed a `nexus-dom` style-binding limitation: a `LiveValue`
nested inside a plain `style` object is silently ignored by `writeStyle`.
The supported working form is one mapped `LiveValue` for the whole style object.
The new renderer uses that form for measured and viewport-sized cells; record
the silent failure for a future `nexus-dom` API or diagnostic decision.

## Documentation UI contract

The documentation shell is intentionally aligned with `nexus-state` and
`styled-atom`: brand at the left, a monospace theme control at the right, the
same responsive layout, an animated collapsible side navigation and a project
footer for external links. Only `morphing-scroll` keeps its `docs` / `playground`
mode switch in the header. The theme control supports click, keyboard input and
pointer dragging. Every site links back to the author's site from its footer.
Documentation uses one full-width main scroll. Header, article grid and footer
content share a centered 1180px inner container; their outer surfaces remain
full-width. On desktop native CSS sticky keeps the side navigation fixed in its
article column while the article moves beneath a translucent header. The article
column stops the menu before the footer; long menus keep their own scroll. The
header gains a subtle tint and
shadow after scrolling. Shared site scrolls do not render edge gradients.

The implementation stays local to each repository for now. This avoids a shared
UI package and cross-project release coupling for a small amount of code. When
changing the shell, check the other two sites and mirror structural or
interaction changes. Accent colors, available links and navigation depth remain
project-specific. README disclosures that represent complete documentation
sections may become side-navigation pages; disclosures that only reveal an
example stay in the article.
