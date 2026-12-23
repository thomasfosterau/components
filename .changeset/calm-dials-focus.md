---
'@thomasfosterau/components': patch
---

`FabMenu` takes focus when its button is pressed in Safari, which doesn't focus a pressed button itself. Escape and moving focus away now close it there after a click, as they do in other browsers.
