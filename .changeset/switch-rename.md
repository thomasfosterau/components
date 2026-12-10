---
'@thomasfosterau/components': minor
---

`Toggle` is now `Switch`, matching bits-ui and other kits; `Toggle` stays exported as a deprecated alias. `Switch` gains `readOnly` (focusable, but a click or Space changes nothing), announces `required` through `aria-required`, and takes `uncheckedValue`, submitted under `name` while the switch is off.
