---
'@thomasfosterau/components': minor
---

feat(components): `Dialog` gains `modal` modes and `closeOnOutsidePress`

`modal` is `true` (the default), `'trap-focus'` (focus stays inside, the page stays usable) or `false` (non-modal; focus moving out asks to close it). `CloseReason` gains `'focus-out'` for that request. `closeOnOutsidePress={false}` keeps a modal dialog open on a press outside.
