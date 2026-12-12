---
'@thomasfosterau/components': patch
---

`LinkPreview` stays closed after Escape when the card had opened under a resting pointer, instead of reopening on that pointer's late hover. It opens again once the pointer moves or the link takes focus.
