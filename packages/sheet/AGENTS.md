# @thomasfosterau/components-sheet

An accessible spreadsheet grid with its own formula engine.

## Boundary

- Imports nothing from `@thomasfosterau/components`, whose components are only on its root barrel, which packages may not import. It has no runtime dependencies beyond Svelte.
- `src/lib/index.ts` is the only entry point.

## Invariants

- The model (`model.ts`, `formula.ts`, `evaluate.ts`, `value.ts`, `csv.ts`) is plain TypeScript with no Svelte, so it runs on a server and in unit tests. The view state is `sheet-view.svelte.ts`; `Sheet.svelte` only renders and routes events.
- Recalculation is a topological sort over the changed cells' dependents; anything left in a cycle is `#CIRC!`. Never recurse through dependents.
- The grid renders only the rows and columns in view (`layout.ts`) and states the full size with `aria-rowcount` / `aria-colcount`. Rows are a fixed height; columns may differ.
- Layout the virtualisation depends on is in scoped `<style>` or inline styles, not Tailwind classes: the browser suite loads no Tailwind.

## Testing

`tests/model.test.ts` covers formulas, recalculation, undo and CSV; `tests/navigation.test.ts` keys and layout; `tests/Sheet.test.ts` the grid in a browser.
