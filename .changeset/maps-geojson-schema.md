---
'@thomasfosterau/components': minor
'@thomasfosterau/components-mapbox': minor
---

`/maps` checks GeoJSON with the schemas of `@thomasfosterau/effect-ext`, so it now needs `effect` (`^4.2.0`) and `@thomasfosterau/effect-ext` (`^0.16.0`). They are optional peers of `@thomasfosterau/components`, whose other entries don't need `effect-ext`, and required peers of the map engine packages. The public types are unchanged and hold no Effect type.

`geometryShapes()` also reports `NaN`, infinite and single-number positions as `malformed` wherever they are in the geometry, a hole included, and reads a `Multi…` geometry with no members as nothing to edit instead of as `malformed`.
