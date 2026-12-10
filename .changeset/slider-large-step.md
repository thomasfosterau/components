---
'@thomasfosterau/components': minor
---

`Slider` gains `largeStep` (Shift with an arrow, Page Up and Page Down; a tenth of the scale by default, as before), and in range mode `minStepsBetweenValues` and `thumbCollisionBehavior` (`'swap'`, the default and the old behaviour, `'push'` or `'none'`). Page Up and Page Down now go through the same rule, so they stop at a neighbouring thumb unless it pushes.
