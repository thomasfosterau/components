---
'@thomasfosterau/components': patch
---

`ContextMenu`'s long press on touch and pen now opens after 500 ms held within 10 px (it was 700 ms, cancelled by any movement), and a press outside just after it opens no longer closes it. A right-button release at the point the menu opened no longer picks the item under it.
