---
'@thomasfosterau/components': minor
---

`Viewport` gains an optional `scaleX`: an extra horizontal scale for the view, applied in `screenToCanvas`, `canvasToScreen`, `zoomAbout` and the canvas transform, while pan keeps working in screen pixels. `maps/geojson.ts` adds `viewScaleX(frame)`, the cosine of the frame origin's latitude, so a plan drawn in a geo frame renders with the right proportions away from the equator (a square bed at Melbourne's latitude was ~27% too wide) without touching the stored data — `canvasFromGeo`/`geoFromCanvas` are unchanged, so boundaries still round-trip exactly, and hit tests stay exact because pointers convert through the same scale.
