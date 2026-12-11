---
'@thomasfosterau/components': patch
---

`EventCalendar` with no `view` now picks the agenda from its own width (under 640px as it mounts) rather than the viewport's, so a calendar in a side panel or a narrow column opens on the agenda, and a wide one on a phone in landscape keeps the month.
