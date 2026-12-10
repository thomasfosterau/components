---
'@thomasfosterau/components': patch
---

`TreeView` swaps Left and Right in right-to-left pages: Left expands and Right collapses. `TreeView`, `Cascader` and `SortableList` now also follow a `DirectionProvider`, falling back to their own element's direction.
