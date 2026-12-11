---
'@thomasfosterau/components': minor
---

`NumberField` takes `smallStep` (Alt+Arrow, a tenth of `step` by default), `allowWheel` (the wheel steps a focused field; off by default) and `onValueChange`, called with each typed value and each step. Arrow keys and the stepper now step from a typed, uncommitted value rather than the last committed one.
