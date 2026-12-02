# morphing-scroll-nexus-dom

Renderer package for Morphing Scroll on `nexus-dom`. This package is under
development and is not published.

The source lives beside the React package so both renderers can use the same
scroll calculations and gesture code. The published packages will have separate
entry points, dependencies, and versions. The React package remains on its
current API while the new renderer is built and tested.

## Current slice

`ResizeTracker` and `IntersectionTracker` use the `nexus-dom` owner
lifecycle. The first
`MorphScroll` slice supports fixed viewport and object sizes, vertical or
horizontal layout, and mouse wheel mapping for horizontal scrolling. It reuses
the React package's uniform placement algorithm. Position lives in a
component-local store and survives a tracked parent update.

`MorphScroll` currently accepts static JSX objects. Measured objects, lazy
rendering, sliders, custom controls, gestures, and the other existing modes
are pending. Fixed-size objects support `render="virtual"`; visible indices live
in the component store, and the renderer retains overlapping keyed rows as
the window moves. Passing a reactive list as one child reports an error
instead of treating the whole list as one scroll object. The package remains
private.

The slice has unit tests and Chromium browser tests for real scroll geometry
and virtual row identity.

## Store ownership

Calling `store()` inside a plain component creates a distinct descriptor for
each mounted instance. The local `nexus-dom` 1.0.2 build preserves that store
when a tracked parent updates and disposes its resources when the component
leaves the tree. A later mount creates a fresh store. Descriptors declared
outside components remain app-scoped.

Development uses the sibling `nexus-dom` repository through a local
`file:` dependency. The peer range records the minimum version required by
the package; the renderer has not been published yet.

## Port order

1. Extract more renderer-independent layout, page, gesture, and command code
   from `MorphScroll`.
2. Port the remaining modes incrementally, checking equivalent
   browser behavior against the React implementation.
3. Add ESM/CJS builds, declaration files, package smoke checks, and migration
   documentation before the first release.
