---
'@thomasfosterau/components': minor
---

Add `DirectionProvider` and a `direction` key on the components context. Sliders, `DropdownMenu`, `ContextMenu`, `NavigationMenu`, `ImageCompare` and `Lightbox` now follow it, falling back to the document's direction, so their arrow keys flip in right-to-left pages without a per-component `dir`. `ImageCompare` and `Lightbox` keep their `dir` prop as an override.
