---
'@thomasfosterau/components': patch
---

`Combobox` and `Autocomplete` filter faster: the text filter folds the query once per keystroke, remembers each label it has folded, and passes a string locale to `toLocaleLowerCase` as a string, which V8 folds far faster than a one-element list. Matches are unchanged.
