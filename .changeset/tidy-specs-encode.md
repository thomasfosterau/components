---
'@thomasfosterau/charts': patch
---

`encodeSpec` now throws a `SpecValidationError` carrying the schema's issue text when a document doesn't satisfy the spec, as `parseSpec` does. Before, it threw Effect's own schema error.
