---
'@thomasfosterau/components': patch
---

Typeahead in `Listbox`, `Cascader`, `TreeView` and `WheelPicker` now shares one implementation:

- A doubled letter matches a label that starts with it doubled ("Aaron" for "aa"). Otherwise it keeps cycling.
- A key that matches nothing clears the query.
- Space types a space while a query is under way, so "New York" can be reached; after a pause, Space selects as before.
- IME composition and Alt, Ctrl or Meta chords no longer type.
