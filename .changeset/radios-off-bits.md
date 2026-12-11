---
'@thomasfosterau/components': patch
---

`RadioGroup`, `ColorSwatchGroup` and `Rating` no longer use bits-ui. `RadioGroup` and `ColorSwatchGroup` are native `<input type="radio">`s under a `role="radiogroup"`: one tab stop, arrows (all four, wrapping, ← / → following `DirectionProvider`) that move and pick, read-only options that take focus without being picked, and native form posting under `name`. Their radios now report `checked` natively rather than `aria-checked`, and `RadioGroup` draws its marker with daisyUI's `radio`. `Rating` is a hand-rolled slider with the same keys, digit entry, half steps, hover preview and first-star clearing; its star wrappers are now `[data-rating-item]`.
