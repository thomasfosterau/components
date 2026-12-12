---
'@thomasfosterau/components': patch
---

Date components: arrow keys keep focus in a `Calendar` or `RangeCalendar` that starts without a value (a regression from taking `DateTime`). A whole date pasted into a `DateField` or `DatePicker` segment (ISO or the locale's numeric order) sets the value. An Escape that ends IME composition no longer closes the `DatePicker` calendar.
