# @thomasfosterau/components-code

An accessible code field for [`@thomasfosterau/components`](https://github.com/thomasfosterau/components/blob/trunk/packages/components/README.md) forms, on [CodeMirror 6](https://codemirror.net/): highlighting, line numbers, bracket matching, and diagnostics shown in place and listed under the field, plus a two-pane diff view.

It is a separate package so that an application with no code field never installs CodeMirror. Each language is its own entry, so a JSON-only page ships no SQL grammar.

## Install

```sh
pnpm add @thomasfosterau/components-code
```

CodeMirror comes with it; `svelte` (`^5.40.0`) is the only peer. The editor's colours are daisyUI's theme variables, so it follows `data-theme`; add this package's `dist/` to Tailwind's `@source` beside the core library's.

## Example

```svelte
<script lang="ts">
  import { FormField } from '@thomasfosterau/components';
  import { CodeEditor } from '@thomasfosterau/components-code';
  import { json, jsonSyntax } from '@thomasfosterau/components-code/json';

  let spec = $state('{\n  "mark": "bar"\n}');
</script>

<FormField label="Chart spec">
  {#snippet children(control)}
    <CodeEditor {...control} bind:value={spec} name="spec" language={json()} lint={jsonSyntax} />
  {/snippet}
</FormField>
```

## Exports

| Entry | Exports |
| --- | --- |
| `.` | `CodeEditor`, `CodeDiff`, `formatJson`, the daisyUI theme (`daisyCodeTheme`), and the `Diagnostic` / `LintSource` types |
| `./json` | `json()` (also for GeoJSON and chart specs) and `jsonSyntax`, a `lint` source for parse errors |
| `./markdown` | `markdown()` |
| `./css` | `css()` |
| `./sql` | `sql(dialect)`: `'standard'`, `'postgresql'` or `'sqlite'` |
| `./yaml` | `yaml()` |

Props, ARIA and keyboard behaviour are in each component's doc comment; the [guide](https://github.com/thomasfosterau/components/blob/trunk/packages/code/docs/code-editor.md) covers the field contract, leaving the editor with the keyboard, and lint sources.

## License

MIT © Thomas Foster
