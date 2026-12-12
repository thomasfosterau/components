---
'@thomasfosterau/components': minor
---

`VirtualList` lays items out in lanes when its list element is a CSS grid: give it one through the new `listClass` (`grid grid-cols-3 gap-2`). The lane count and row gap are read from the computed style, so `repeat(auto-fill, …)` works and follows the width; the window counts rows of lanes, and `scrollToIndex` brings the row holding the item into view.
