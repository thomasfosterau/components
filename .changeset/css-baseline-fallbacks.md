---
'@thomasfosterau/components': patch
---

Drop the JavaScript fallbacks for features that are now Baseline. `PageHeader`'s collapsing title runs only on a CSS view timeline (a browser without scroll-driven animations shows no compact bar), `Textarea`'s `autoGrow` relies on `field-sizing: content` (without it the field keeps `minRows` lines and scrolls), and `WheelColumn` commits on `scrollend` alone.
