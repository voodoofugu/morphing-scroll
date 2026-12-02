# React 3.x parity

This is the implementation checklist for matching the public behavior of
`morphing-scroll` 3.x. A checked row needs public types, a browser behavior
check where geometry or input matters, lifecycle coverage, and migration notes.
The staged 0.1 package has a smaller documented API and does not close this
checklist. Keep the parity claim tied to verified behavior, not to the package
version or publication status.

| Area | Current state | Remaining work |
| --- | --- | --- |
| One-axis scroll and fixed objects | Working | `objects.lines`, `order`, `align`, empty handling |
| Natural-size objects | Normal-flow lists and static measured virtual windows work | Keyed measured lists and mixed layouts |
| First-child sizing | Static one-axis sliders work | Virtual and reactive collections |
| Wrapper | Basic box | `margin`, `minSize`, `align` |
| Viewport and object pages | One-axis page model works | Hybrid pairs and variable-size object pages |
| Direction and origin | `x` and `y` work | `hybrid`, `fromRight` |
| Position policies | Initial pixel position works | `"end"`, `stickToEnd`, `loop` |
| Render windows | Fixed-size `virtual` and `lazy`; static measured one-axis windows in both modes | Keyed measured lists, further layout modes, `deferLoadOnScroll` |
| Inputs | Wheel, mouse/pen drag, arrow keys work | Touch gesture ownership, momentum, nested pointer handoff, configurable keys and wheel modes |
| Bars and arrows | Custom thumb, page markers, arrow content work | Bar window/reverse/hover settings, arrow space reservation, full slider bar drag |
| Edges and visibility | One-axis CSS signals work | Edge content/orientation and hybrid behavior |
| Events | Position and scrolling activity work | Overscroll, navigation, rendered-key callbacks |
| Commands | Internal page commands work | Public `ref` handle: `scrollTo`, `scrollToObject`, `step`, `pan`, `moveFocus` |
| Drag integrations | Content and thumb drag work | `autoScrollOnDrag`, custom drag handoff |
| Async content | None | `suspending`, `fallback`, deferred loading |
| Trackers | Resize and intersection observers work | Match all 3.x style/measurement cases |

The browser playground and tests use the sibling local `nexus-dom` checkout.
Before a parity claim, run the old 3.x behavior fixtures against the new public
API where possible, then run `npm run release:check` and inspect the staged
tarball's dependency and export surface.
