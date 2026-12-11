---
'@thomasfosterau/components': minor
---

`keyboardInset()` is a new attachment that writes `--keyboard-inset` while a touch device's software keyboard covers the bottom of the page. The pure detection behind it, `keyboardStep`, is exported too. `BottomSheet` and `SaveBar` now use it, so they sit above the keyboard instead of under it.
