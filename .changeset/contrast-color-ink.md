---
'@thomasfosterau/components': minor
---

`Badge` with a `colourToken` now honours `variant`: `soft` stays the default look, and `solid` fills the badge with the token's colour and writes its text in `contrast-color()` of it. `ColorSwatchGroup` draws the checked swatch's check in `contrast-color()` too, so it works for any colour the browser understands; the internal `contrastingInk` helper is gone.
