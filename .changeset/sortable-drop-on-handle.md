---
'@thomasfosterau/components': minor
---

`SortableList`: while a row is held from the keyboard, activating another row's handle drops it at that row's place, and moving focus between handles no longer cancels the move. The list, the held row and its handle carry `data-moving`, and the row it would land next to carries `data-drop-position="before" | "after"`.
