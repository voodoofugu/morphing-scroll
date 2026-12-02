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

1. Extract renderer-independent layout, page, gesture, and command code from
   `MorphScroll`.
2. Port the scroll DOM and existing modes incrementally, checking equivalent
   browser behavior against the React implementation.
3. Add ESM/CJS builds, declaration files, package smoke checks, and migration
   documentation before the first release.
