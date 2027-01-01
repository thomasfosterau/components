---
'@thomasfosterau/components': minor
---

`EntityForm` needs `@thomasfosterau/effect-forms-svelte` 0.13 or later, and can do more with it:

- It renders `defineForm` definitions, as well as `defineEntityForm`'s.
- A select takes its options when the form renders, from its entry or from `fieldProps[key].options`.
- A select that isn't `required` can be set back to blank. Mark one `required: true` if its field must have a value.
- With the form library's `enhanceForm(form, { keep })`, a submission kept on the device shows `keptLabel` above the buttons, or your `status` snippet. A create form then starts afresh under a new client id, and an update form keeps what was typed.
- `repeatable` starts a create form afresh after the server accepts a submission.
- `hiddenValues` sets hidden entries after the form is on the page.
- Two forms on one page no longer share control ids. Ids now start with a prefix unique to the form, where they started with `entity-form`: pass `idPrefix="entity-form"` to keep the old ones. A widget is given its control's `id`, before its own props.

Hidden entries no longer count as unsaved changes.
