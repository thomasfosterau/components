# @thomasfosterau/components-maplibre

The MapLibre engine for the core's `/maps`. It is its own package because `maplibre-gl` is its required peer. Built and tested like `packages/mapbox`.

## Boundary

- Reaches `@thomasfosterau/components` only through its published `/maps` and `/testing` entries, resolved via `exports` to the sibling's built `dist/`, so `check` and `test:unit` depend on the sibling's `build`.
- Never imports the worker itself: `?worker&url` is Vite's syntax, so the app passes `workerUrl`. Tests and stories do that import.

## Invariants

- The engine's `create` is the only runtime `import('maplibre-gl')` (and the only CSS import) in the package.
- `src/lib/index.ts` is the only entry point.

## Testing

`tests/Map.test.ts` draws with the real engine and worker, from a style in a `data:` URL, so nothing needs a token or network. `tests/engine-contract.test.ts` runs the shared contract on a stand-in for `maplibre-gl`.
