---
'@thomasfosterau/components': minor
---

feat(components): option groups for `Select` and `MultiSelect`, and `MultiSelect` gains `readonly` and native `required`

A `FieldOption` takes a `group`, which `Select` renders as an `<optgroup>` and `MultiSelect` as a named group with a heading; `groupFieldOptions` splits a list into those runs. `MultiSelect`'s `readonly` keeps the list browsable but its selection fixed, and a `required` `MultiSelect` now blocks a wrapping form's submission while nothing is selected.
