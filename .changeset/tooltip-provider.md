---
'@thomasfosterau/components': minor
---

New `TooltipProvider`: the `Tooltip`s inside it share one state, so once one has shown the next opens without the delay, and one shows at a time. A lone `Tooltip` still needs no provider. `Toolbar` wraps its controls in one. `Tooltip`'s `openDelay` now defaults to its provider's (400 ms alone, as before).
