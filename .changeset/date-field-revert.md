---
'@thomasfosterau/components': patch
---

`DateField` puts the last date back when focus leaves with only some segments emptied, instead of leaving a half date that holds no value; emptying every segment still clears it. `FormField` no longer marks a field touched when its control moves focus into a popup before naming it with `aria-controls`, as `DatePicker` does when its calendar opens.
