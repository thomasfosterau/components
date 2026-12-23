---
'@thomasfosterau/components-import': minor
---

The last step of `ImportMapper` (`ImportSubmit`) now lets the user fix the rows that do not fit. They are in an editable grid of the source cells: a fixed cell has its row mapped again, and a row can be left out, so an import no longer needs the file changed and chosen again. `result.edits` holds the fixes, and `result.excluded` includes the rows the user left out under every `invalidRows` policy.

On `ImportSubmit`, `edits` and `excluded` are bindable and `onFieldSelect` makes each field's count of issues a button. The grid replaces the list of issues: `issueLabel` is gone, `issueMessage` takes the column's header rather than the field's name, and `issueLimit` is how many rows are marked at a time.
