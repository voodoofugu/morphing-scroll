# morphing-scroll-nexus-dom

Renderer package for Morphing Scroll on `nexus-dom`. This package is under
development and is not published.

The source lives beside the React package so both renderers can use the same
scroll calculations and gesture code. The published packages will have separate
entry points, dependencies, and versions. The React package remains on its
current API while the new renderer is built and tested.

## Current slice

`ResizeTracker` is ported and tested with the `nexus-dom` owner lifecycle.
`MorphScroll`, `IntersectionTracker`, packaging, and browser behavior tests
are still pending. The package is private until those parts are ready.

## Store ownership finding

Calling `store()` inside a plain component creates a distinct descriptor for
each mounted instance. This isolates two scrolls in the same app.

The resolved store still belongs to the app: its `setup` and `mount` cleanup
runs at `app.dispose()`, even when the component root has already been
disposed. Component `onCleanup()` runs at root disposal. A parent tracked
component update also replaces the plain child component boundary, recreating
its locally declared descriptor and resetting its state. Keep scroll DOM
resources on the component owner, but do not use this local descriptor pattern
for scroll position until `nexus-dom` supports state that survives normal
parent updates and is disposed with the child owner.

## Port order

1. Establish per-scroll state ownership and cleanup with two independent
   scroll instances.
2. Extract renderer-independent layout, page, gesture, and command code from
   `MorphScroll`.
3. Port the scroll DOM and existing modes incrementally, checking equivalent
   browser behavior against the React implementation.
4. Add ESM/CJS builds, declaration files, package smoke checks, and migration
   documentation before the first release.
