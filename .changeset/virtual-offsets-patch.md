---
'@thomasfosterau/components': patch
---

A measured `VirtualList` (and the virtual `DataGrid`) no longer re-reads every row's key and size each frame new rows report their height: it patches its offsets from the first resized row. Long measured lists scroll with much less work per frame. Rows' keys must stay unique, as before.
