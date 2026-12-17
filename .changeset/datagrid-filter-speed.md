---
'@thomasfosterau/components': patch
---

`DataGrid` filters and sorts faster: each row's text is lower-cased once per change to the rows, not on every keystroke; sorting reads each row's value once and compares with one `Intl.Collator`, rather than `localeCompare` per comparison, which is slow with a list of locales. The order is unchanged.
