---
'@thomasfosterau/components-import': minor
---

`applyMapping` now applies every mapping kind a spec can hold: `template` joins columns, `split` and `regex` take part of one, `valueMap` looks a value up, and `custom` runs a transform of the app's own, registered with the new `makeTransforms`. A `column` mapping honours all its parse options: number separators, percentages, true and false words, and date patterns. True and false are now read in any case by default.

`UnsupportedMapping` is gone, as no kind is unsupported. `InvalidMapping` and `UnknownTransform` take its place, for a mapping that can't be applied and a transform that isn't registered.
