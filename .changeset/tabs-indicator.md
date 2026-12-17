---
'@thomasfosterau/components': minor
---

`Tabs` gains `indicator`, a sliding underline (`border`) or pill (`box`) placed by the `--active-tab-*` properties it measures onto the strip, and puts `data-activation-direction` on every part of a panels strip for directional transitions. A disabled tab is now `aria-disabled` rather than `disabled`: the arrow keys reach it, so a screen reader finds it, but it is never selected. `ActivationDirection` is exported from the layout types.
