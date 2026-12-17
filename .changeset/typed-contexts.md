---
'@thomasfosterau/components': patch
---

Every context now comes from one typed helper with a private object key, so each setter and getter share one type. `Accordion`, `Toolbar` and `TooltipProvider` no longer use global `Symbol.for` keys: like every other context, they now match only within one copy of the package. Error messages for a missing provider are unchanged.
