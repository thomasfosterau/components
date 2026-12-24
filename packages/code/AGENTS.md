# @thomasfosterau/components-code

The CodeMirror 6 code field. It is its own package because CodeMirror is its dependency. Built and tested like `packages/maplibre`.

## Boundary

- Imports nothing from `@thomasfosterau/components` at runtime: it takes `FieldControl` by its props (`id`, `labelId`, `describedBy`, `invalid`, `required`). The core is a dev dependency, for tests and stories.
- Each language is a sub-entry in `src/lib/languages/`; the root entry imports no `@codemirror/lang-*`. `bundle-budgets.json` forbids them there.

## Invariants

- `@codemirror/state` and `@codemirror/view` have one copy each (`overrides` in `pnpm-workspace.yaml`): CodeMirror checks extensions by identity.
- Colours come from daisyUI's CSS variables (`src/lib/theme.ts`), never hex values.
- The content element carries the field's name, description and state through `EditorView.contentAttributes`, reconfigured in a compartment when they change.

## Testing

Browser mode, as in `packages/components`; `*.ssr.test.ts` runs under Node for the `<textarea>` fallback. Stories render in that package's Storybook.
