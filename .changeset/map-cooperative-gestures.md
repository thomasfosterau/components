---
'@thomasfosterau/components-mapbox': minor
---

`DynamicMap` (and `Map`'s live map) uses Mapbox's `cooperativeGestures` instead of its own scroll-zoom toggling and hint overlay: the wheel zooms with Ctrl/⌘ held, and two fingers move the map on touch, which one finger used to do. Mapbox draws the hint. New `zoomHintLabel` and `zoomHintMacLabel` props localise the desktop hint beside `panHintLabel`.
