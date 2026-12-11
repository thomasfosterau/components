---
'@thomasfosterau/components': minor
---

feat(components): `Combobox` filters by locale, ignoring accents, and `required` blocks the form

A static `Combobox` list now matches without regard to case or accents, folding case by the context's locale, and takes `filter` (`'contains'`, `'wordStart'` or a function). `createTextFilter` and `foldText` are exported. A `required` `Combobox` now stops a wrapping form submitting until an item is chosen, and Escape on a closed one clears its text and selection.
