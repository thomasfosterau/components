---
'@thomasfosterau/components': minor
---

New `Form`: a `<form>` (with `novalidate` and the components context's `enhance`) that, after a submit or an enhanced request settling, focuses the first control marked `aria-invalid="true"` and selects its text. `focusFirstInvalid(form)` exports the same rule: an invalid group passes focus to its first enabled control, a radio to its group's checked radio, `form=` controls count, disabled ones are skipped.
