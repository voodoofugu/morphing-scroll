# Changelog

## 0.1.0

- Add fixed-size vertical and horizontal scrolling through `nexus-dom`.
- Support responsive `size="auto"` and cross-axis `objects.size="full"`.
- Support naturally sized objects in normal flow, including live store lists.
- Measure static cells from their first child and align object slider pages,
  preserving the active page through container resize; add button and keyboard
  page stepping.
- Add virtual rendering for static JSX and reactive store lists with keyed DOM retention.
- Port `ResizeTracker` and `IntersectionTracker`.
- Add a standalone browser playground for local integration checks.
- Ship ESM and CommonJS builds with declarations and a required `nexus-dom` peer.
