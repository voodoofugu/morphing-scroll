# morphing-scroll — project context and decision log

## nexus-dom renderer

The new renderer is being developed as the separate
`morphing-scroll-nexus-dom` package in the directory of the same name.
Keeping it in this repository lets both packages share scroll mechanics
without copying code or publishing a third core package. The React package
keeps its existing API and release line while the new renderer is tested.

The first integration test confirms that a `store()` descriptor created
inside a component isolates instances, but its resolved store and lifecycle
cleanup remain app-owned after that component's root is disposed. Scroll DOM
resources therefore use component `onCleanup()` for now. A tracked parent
update also replaces a plain child boundary and recreates its local store,
resetting its state. Per-instance store ownership and retention across normal
parent updates must be resolved before porting the main component.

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
