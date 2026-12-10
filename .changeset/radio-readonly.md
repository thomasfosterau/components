---
'@thomasfosterau/components': minor
---

`RadioGroup` gains `readOnly` (the arrow keys still move focus, but nothing can be picked; `aria-readonly` on the group), and an option can be read-only on its own through `FieldOption`'s new `readOnly`. Enter no longer picks an option, as with a native radio.
