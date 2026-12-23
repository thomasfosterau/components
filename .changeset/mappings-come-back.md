---
'@thomasfosterau/components-import': minor
---

`ImportMapper` can save a mapping and use it again. `onSaveMapping` adds a named "Save mapping" to the last step, and `presets` takes what was saved: a file with the same format and column headers, in any order, is read and mapped as the matching one says, and the user can choose another or none.

The core adds `isSameSource`, which compares two fingerprints, and `resolveColumn`, which finds the column a `ColumnRef` names.
