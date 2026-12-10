---
'@thomasfosterau/components-mapbox': minor
---

`Map` takes `upgrade`: `'hydrate'` (the default, as before), `'visible'` (once the raster nears the viewport) or `'interaction'` (only when the reader presses an explore button over the raster, named by the new `exploreLabel` prop, after which focus moves to the live map). With `'interaction'`, a page whose reader never touches the map downloads no Mapbox GL code.
