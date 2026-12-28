---
'@thomasfosterau/components-sheet': patch
---

Chained `^` groups from the left, as Excel does, so `=2^3^2` is 64 where it evaluated to 512. A workbook opened through `/xlsx` no longer recalculates to a different number, and one saved from a `Sheet` no longer changes when Excel recalculates it.
