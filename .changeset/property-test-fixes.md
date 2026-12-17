---
'@thomasfosterau/components': patch
---

Fix three edge cases found by new property tests. `parseNumber` now reads locales that write their own digits (Arabic-Indic in `ar-EG`, Persian in `fa-IR`, Bengali in `bn-BD`) and the bidirectional marks some put around a sign, and reads a percentage's decimal separator in locales where it differs from `.` (it was learnt from a sample with no fraction). `formatColor`'s `hsl()` writes the hue to a tenth of a degree, so a colour read back from it is no more than one step off per channel.
