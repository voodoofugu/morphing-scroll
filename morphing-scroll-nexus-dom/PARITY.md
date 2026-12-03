# React 3.x parity

This is the implementation checklist for matching the public behavior of
`morphing-scroll` 3.x. A checked row needs public types, a browser behavior
check where geometry or input matters, lifecycle coverage, and migration notes.
The staged 0.1 package has a smaller documented API and does not close this
checklist. Keep the parity claim tied to verified behavior, not to the package
version or publication status.

| Area | Current state | Remaining work |
| --- | --- | --- |
| One-axis scroll and fixed objects | Numeric cells fill the cross axis, with `objects.lines`, `order`, last-line `align`, empty fallback, and empty clearing for fixed-size static/live objects; browser checked for both axes, resize, `fromRight`, virtual windows, and live lists | Mixed-size grids and empty clearing in slider modes |
| Natural-size objects | Normal-flow lists and keyed measured windows work, including empty clearing for static/live objects | Mixed layouts and sparse estimate refinement |
| First-child sizing | Static one-axis sliders work | Virtual and reactive collections |
| Wrapper | `margin`, `minSize`, and `align` work with one-axis fixed, virtual, and page layouts and fixed hybrid grids | Measured hybrid and remaining layout combinations |
| Viewport and object pages | One-axis page model works | Hybrid pairs and variable-size object pages |
| Direction and origin | `x`, `y`, one-axis `fromRight`, and fixed-size static/live hybrid scroll grids with `fromRight` work | Measured hybrid layouts, hybrid sliders and remaining right-origin interactions |
| Position policies | Initial pixel/end position and `stickToEnd` work on one axis or independently on fixed hybrid axes | `loop`; measured hybrid axes |
| Render windows | Fixed-size and keyed measured one-axis windows in `virtual` and `lazy` modes, plus fixed-size static/live hybrid windows; `deferLoadOnScroll` holds new content until idle, with loading fallback in virtual mode; scroll windows expose list roles and ARIA positions | Further layout modes |
| Inputs | Wheel, mouse/pen drag, and `controls.keys` pan/step/focus modes work on one axis; hybrid wheel priority switches with Shift or configured key combinations, uses the matching diagonal channel, and falls back to the scrollable axis; nested native overflow gets wheel priority, controlled wheel bursts hand off at an edge, and disabled wheel control leaves commands available. Content drag uses the shared pointer runtime. Touch content drag uses the original gesture handler: scroll mode has inertia and visual overscroll; object and viewport slider pages settle on release. Chromium checks both scroll axes, right origin, default wheel controls, and a button inside a slider. Touch also drags one-axis slider markers and a right-origin thumb. | Nested pointer handoff, gesture ownership across native overflow, advanced touch bar paths, and remaining gesture combinations. |
| Bars and arrows | Native `bar: true` works on one or both axes; custom thumb, page markers with `bar.maxItems`, one-axis `bar.reverse` and `bar.showOnHover`, pointer drag on `slider` bars, direct or configured arrow content, and `arrows.reserveSpace` work | Hybrid custom bars and sliders, remaining bar settings and touch gesture coverage |
| Edges and visibility | One-axis edge content, orientation, thickness, disabled class, and CSS visibility signals work; fixed hybrid objects report two-axis visibility and clipped sides, with four independent edges | Remaining visibility and edge combinations |
| Events | Position, scrolling activity, rendered-key, and one-axis page navigation callbacks work | Overscroll; navigation for all command and gesture paths |
| Commands | Public `ref` handle supports `scrollTo`, `scrollToObject`, `step`, `pan`, and one-axis `moveFocus`; fixed grid focus follows geometry, including virtual objects and `fromRight` | Hybrid target pairs, mixed-size focus, command navigation events |
| Drag integrations | Content and thumb drag work | `autoScrollOnDrag`, custom drag handoff |
| Async content | Deferred loading and `fallback.loading` for one-axis virtual windows; `fallback.empty` and clearing for empty static/live scroll objects, including fixed hybrid grids | `suspending`, empty clearing in slider/first-child layouts, other async paths |
| Trackers | Resize and intersection observers work | Match all 3.x style/measurement cases |

The browser playground and tests use the sibling local `nexus-dom` checkout.
Before a parity claim, run the old 3.x behavior fixtures against the new public
API where possible, then run `npm run release:check` and inspect the staged
tarball's dependency and export surface.
