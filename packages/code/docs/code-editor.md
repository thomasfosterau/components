# CodeEditor

`CodeEditor` is a form control: put it in a `FormField` and spread the `FieldControl` onto it. CodeMirror's content element is the textbox (`role="textbox"`, `aria-multiline="true"`); a `<label for>` can't name a contenteditable, so the editor points `aria-labelledby` at the field's label (`labelId`). Without a `FormField`, give it `label`.

## Leaving with the keyboard

Tab indents, as in any code editor, so it can't also move focus. Press **Escape, then Tab** (or Shift+Tab) within two seconds to leave; the textbox's description says so (`tabEscapeHint`). With `tabIndents={false}`, Tab leaves at once and indentation is by the editor's commands only.

## Diagnostics

`lint` takes `(text, signal) => Diagnostic[]` (or a promise of them). It runs `lintDelay` milliseconds after the last edit, and `signal` aborts when the text changes again, so a slow source (a schema check, a request) can stop early. Each problem shows as a wavy underline and a gutter marker, and in a list under the editor whose buttons move the cursor to it. The count (`diagnosticsLabel`) is a polite status. Any `error` makes the textbox `aria-invalid`; so does the field's own `invalid`.

`jsonSyntax` from `/json` reports the first parse error. To validate against a schema, write a source that parses the text and maps your validator's failures to `Diagnostic`s (`from` and `to` are offsets in the text).

## Forms and hydration

With `name`, a hidden input submits the text. Before hydration, and without JavaScript, the field is a plain `<textarea>` with the same name, so a progressively enhanced form still posts; what is typed into it carries over when the editor mounts.

## CodeDiff

`CodeDiff` shows `original` (read-only) beside `modified` (bindable, editable unless `readonly`), with changed lines marked by a gutter and a background, and a status line counting the changes. Each side is a textbox named `originalLabel` / `modifiedLabel`.
