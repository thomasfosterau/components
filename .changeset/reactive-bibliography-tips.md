---
'@thomasfosterau/components': patch
---

`ReferenceList` and `FootnoteList` now grow when a citation or footnote registers after they render, and a `TipStore`'s state is reactive, so anything reading `getState` or `shouldDisplay` in a template follows `dismiss`, `complete` and `resetAll`.
