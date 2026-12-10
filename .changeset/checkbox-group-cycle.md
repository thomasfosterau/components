---
'@thomasfosterau/components': minor
---

`CheckboxGroup`'s `selectAll` parent now cycles mixed → all → none → the last mix (or all, when there was none), so a stray press doesn't lose a hand-picked selection. A press on an option forgets the mix.
