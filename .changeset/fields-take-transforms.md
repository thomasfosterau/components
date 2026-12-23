---
'@thomasfosterau/components-import': minor
---

`ImportMapper` and `ImportFieldMap` now let the user fill a field in every way a spec can: the same value on every row, several columns joined, one part of a column, what a pattern finds in it, or another value for each value. A column's options say how it writes numbers, dates, true and false, and empty cells. Pass `transforms` and `transformChoices` to offer transforms of your own; `labels` on `ImportFieldMap` holds the new strings.

Each field's sample now shows what the mapping gives, as the target reads it, and says when a sampled row does not fit. A `FieldChoice` can carry a `parse` and a `transform` beside its `column`.
