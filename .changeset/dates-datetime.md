---
'@thomasfosterau/components': minor
---

`Calendar`, `RangeCalendar`, `DateField`, `DatePicker` and `DateRangePicker` take Effect's `DateTime`, a `Date` or an ISO string as well as a `DateValue`, and give a changed value back in the kind passed in. `minValue`, `maxValue` and `month` take any of them; `isDateDisabled`, `isDateUnavailable` and the `day` snippet receive the value's kind. A value that starts empty comes back as a `DateTime`, or as the `valueType` you set (`'iso'`, `'date'`, `'datevalue'`): an app binding an empty `DateValue` today should set `valueType="datevalue"`. `effect`, an optional peer, is now required by the `@thomasfosterau/components/dates` entry; the root barrel (including `DataGrid`'s date editor) doesn't need it.
