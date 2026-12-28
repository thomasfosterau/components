---
'@thomasfosterau/charts': patch
'@thomasfosterau/components': patch
'@thomasfosterau/components-import': patch
'@thomasfosterau/components-sheet': patch
---

Adapt to the `thomasfosterau` group's six updates (`alchemy-github` 0.3.2, `effect-document` 0.6.0, `effect-forms`/`effect-forms-svelte` 0.9.0, `effect-parse` 0.10.0, `effect-richtext` 0.12.0), and widen the matching peer ranges. `EntityForm` and its suite and story import `defineEntityForm` and the form types from `@thomasfosterau/effect-forms-svelte/EntityForm`, and `FormStore` from `…/FormStore`, where 0.9 moved them off the root export. The import mapper reads `Format.reader`/`writer` and CSV reader options as the `Option`s effect-document 0.6 makes them, and takes a formula cell's typed, optional result.
