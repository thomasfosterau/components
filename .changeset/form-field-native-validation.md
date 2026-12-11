---
'@thomasfosterau/components': minor
---

`FormField` takes `validate`: the control's native constraint message (`required`, `type`, `pattern`, …) shows through `FieldErrors` and `aria-invalid` once focus leaves the field or a submit finds it invalid. App `errors` take precedence, the browser's bubble is suppressed, and a submit focuses the first invalid field. Pair it with `<Form novalidate={false}>`.
