---
'@thomasfosterau/components': patch
---

`LinkPreview` places its card against the line of a wrapped link that the pointer rested on (the first line for keyboard focus), rather than against the whole link's bounding box.

Escape now closes the card at once. Before, a pointer resting where the card opened cancelled bits-ui's delayed close, so Escape did nothing.
