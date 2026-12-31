---
'@thomasfosterau/components': minor
---

`TextInput` with `type="number"` keeps `value` the string that was typed. It used to turn into a number (or `null` when emptied) on the first edit, although it is typed as a string. `DateInput` takes `type="datetime-local"` for a date with a time of day.
