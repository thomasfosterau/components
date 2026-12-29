---
'@thomasfosterau/components-import': minor
---

Move the `@thomasfosterau/effect-document` peer range to `^0.6.0`, and take effect-document 0.6's `Option` shapes on the public types (breaking):

- `ImportReaderOptions`'s `dialect`, `allowVariableColumns`, `inferTypes` and `maxRows` are now `Option`s, matching effect-document's `CsvReaderOptions`, so `Csv.makeCsvReader` is a format's `readerWith` directly and `Csv.format` is an `ImportFormat` as it is. Apps that build their own reader options wrap each set value in `Option.some`; a spec's `source.readerOptions` holds them in the same shape.
- `ImportFormat.reader` is an `Option`, as effect-document 0.6's `Format.reader` is.

The workspace now installs a single copy of effect-document: the duplicate `xlsx` catalog is dropped, `packages/sheet`'s `/xlsx` peer uses the shared `^0.6.0` entry, and the `optimizeDeps.exclude` workaround in `packages/components/vite.config.ts` is gone.
