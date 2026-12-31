---
'@thomasfosterau/components': minor
'@thomasfosterau/components-mapbox': minor
'@thomasfosterau/components-maplibre': minor
'@thomasfosterau/charts': minor
'@thomasfosterau/components-import': minor
---

**Breaking:** the packages need Svelte 5.56.5 or later (was 5.40). Their components now use declaration tags (`{const … = $derived(…)}`) in place of the deprecated `{@const}`, and your build compiles them, so an older Svelte can't parse them.
