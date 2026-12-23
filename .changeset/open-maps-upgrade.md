---
'@thomasfosterau/components': minor
'@thomasfosterau/components-mapbox': patch
---

`/maps` adds `UpgradingMap`, which shows a picture of a map first and swaps in the live one on hydration, in view, or when the reader asks. It takes both halves as snippets, for engine packages to build a `Map` on. `components-mapbox`'s `Map` now uses it, with no change to its props or behaviour.
