---
'@thomasfosterau/components': patch
---

A virtualised `EditableGrid` sets `scroll-axis-lock: none` on its scroller, so a diagonal swipe pans the grid diagonally instead of locking to one axis, in browsers that support it.
