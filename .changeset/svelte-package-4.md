---
'@thomasfosterau/components': minor
'@thomasfosterau/components-mapbox': minor
'@thomasfosterau/components-maplibre': minor
'@thomasfosterau/charts': minor
'@thomasfosterau/components-import': minor
---

The packages are built with `@sveltejs/package` 4, which puts runtime files in `dist/src/` and declarations in `dist/types/`. Imports don't change. If your Tailwind `@source` names a family's directory, add `src`: `@thomasfosterau/components/dist/fields` becomes `@thomasfosterau/components/dist/src/fields`. An `@source` on the whole `dist/` still works.
