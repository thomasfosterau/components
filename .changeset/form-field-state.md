---
'@thomasfosterau/components': minor
---

`FormField` writes `data-focused`, `data-touched`, `data-dirty`, `data-filled` and `data-invalid` on its root, takes a bindable `touched`, a `filled` override, and `showErrors` (`'touched'` holds errors back until the field has been left). Focus moving into a popup the control owns doesn't count as leaving.
