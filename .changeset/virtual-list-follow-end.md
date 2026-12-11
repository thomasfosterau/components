---
'@thomasfosterau/components': minor
---

feat(components): `VirtualList` gains `followEnd`, and removing the focused row keeps focus in the list

`followEnd` starts the list at its end and keeps the end in view as rows are appended while the reader is there, for a chat or a log. Removing the item whose row holds focus now moves focus to the row that takes its place, rather than dropping it to the page.
