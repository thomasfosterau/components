# @thomasfosterau/components-import

## 0.19.0

### Patch Changes

- Updated dependencies [9d31a56]
  - @thomasfosterau/components@0.19.0

## 0.18.0

### Patch Changes

- Updated dependencies [d5d4a6a]
  - @thomasfosterau/components@0.18.0

## 0.17.0

### Minor Changes

- 03cb5b4: **Breaking:** the packages need Svelte 5.56.5 or later (was 5.40). Their components now use declaration tags (`{const … = $derived(…)}`) in place of the deprecated `{@const}`, and your build compiles them, so an older Svelte can't parse them.
- cdaa36f: The packages are built with `@sveltejs/package` 4, which puts runtime files in `dist/src/` and declarations in `dist/types/`. Imports don't change. If your Tailwind `@source` names a family's directory, add `src`: `@thomasfosterau/components/dist/fields` becomes `@thomasfosterau/components/dist/src/fields`. An `@source` on the whole `dist/` still works.

### Patch Changes

- d62c0f2: Spell out the one-letter parameter names in the declarations and doc comments, so an editor shows what each argument is. Behaviour is unchanged.
- Updated dependencies [6b60880]
- Updated dependencies [6b60880]
- Updated dependencies [6f839ee]
- Updated dependencies [6f839ee]
- Updated dependencies [d62c0f2]
- Updated dependencies [03cb5b4]
- Updated dependencies [cdaa36f]
  - @thomasfosterau/components@0.17.0

## 0.16.0

### Minor Changes

- 9408131: Move the `@thomasfosterau/effect-document` peer range to `^0.6.0`, and take effect-document 0.6's `Option` shapes on the public types (breaking):

  - `ImportReaderOptions`'s `dialect`, `allowVariableColumns`, `inferTypes` and `maxRows` are now `Option`s, matching effect-document's `CsvReaderOptions`, so `Csv.makeCsvReader` is a format's `readerWith` directly and `Csv.format` is an `ImportFormat` as it is. Apps that build their own reader options wrap each set value in `Option.some`; a spec's `source.readerOptions` holds them in the same shape.
  - `ImportFormat.reader` is an `Option`, as effect-document 0.6's `Format.reader` is.

  The workspace now installs a single copy of effect-document: the duplicate `xlsx` catalog is dropped, `packages/sheet`'s `/xlsx` peer uses the shared `^0.6.0` entry, and the `optimizeDeps.exclude` workaround in `packages/components/vite.config.ts` is gone.

### Patch Changes

- 953db93: Adapt to the `thomasfosterau` group's six updates (`alchemy-github` 0.3.2, `effect-document` 0.6.0, `effect-forms`/`effect-forms-svelte` 0.9.0, `effect-parse` 0.10.0, `effect-richtext` 0.12.0), and widen the matching peer ranges. `EntityForm` and its suite and story import `defineEntityForm` and the form types from `@thomasfosterau/effect-forms-svelte/EntityForm`, and `FormStore` from `…/FormStore`, where 0.9 moved them off the root export. The import mapper reads `Format.reader`/`writer` and CSV reader options as the `Option`s effect-document 0.6 makes them, and takes a formula cell's typed, optional result.
- Updated dependencies [cc168e8]
- Updated dependencies [953db93]
  - @thomasfosterau/components@0.16.0

## 0.15.0

### Patch Changes

- Updated dependencies [5b4270b]
  - @thomasfosterau/components@0.15.0

## 0.14.2

### Patch Changes

- Updated dependencies [007d2a9]
  - @thomasfosterau/components@0.14.2

## 0.14.1

### Patch Changes

- Updated dependencies [7d1d657]
  - @thomasfosterau/components@0.14.1

## 0.14.0

### Minor Changes

- 6ef4340: `applyMapping` now applies every mapping kind a spec can hold: `template` joins columns, `split` and `regex` take part of one, `valueMap` looks a value up, and `custom` runs a transform of the app's own, registered with the new `makeTransforms`. A `column` mapping honours all its parse options: number separators, percentages, true and false words, and date patterns. True and false are now read in any case by default.

  `UnsupportedMapping` is gone, as no kind is unsupported. `InvalidMapping` and `UnknownTransform` take its place, for a mapping that can't be applied and a transform that isn't registered.

- 1d51e8a: `ImportMapper` and `ImportFieldMap` now let the user fill a field in every way a spec can: the same value on every row, several columns joined, one part of a column, what a pattern finds in it, or another value for each value. A column's options say how it writes numbers, dates, true and false, and empty cells. Pass `transforms` and `transformChoices` to offer transforms of your own; `labels` on `ImportFieldMap` holds the new strings.

  Each field's sample now shows what the mapping gives, as the target reads it, and says when a sampled row does not fit. A `FieldChoice` can carry a `parse` and a `transform` beside its `column`.

- 9a06945: `ImportMapper` can save a mapping and use it again. `onSaveMapping` adds a named "Save mapping" to the last step, and `presets` takes what was saved: a file with the same format and column headers, in any order, is read and mapped as the matching one says, and the user can choose another or none.

  The core adds `isSameSource`, which compares two fingerprints, and `resolveColumn`, which finds the column a `ColumnRef` names.

- 1d51e8a: The last step of `ImportMapper` (`ImportSubmit`) now lets the user fix the rows that do not fit. They are in an editable grid of the source cells: a fixed cell has its row mapped again, and a row can be left out, so an import no longer needs the file changed and chosen again. `result.edits` holds the fixes, and `result.excluded` includes the rows the user left out under every `invalidRows` policy.

  On `ImportSubmit`, `edits` and `excluded` are bindable and `onFieldSelect` makes each field's count of issues a button. The grid replaces the list of issues: `issueLabel` is gone, `issueMessage` takes the column's header rather than the field's name, and `issueLimit` is how many rows are marked at a time.

- 9a06945: `ImportMapper` works with the tables of a Word document: pass `Docx.format` from `@thomasfosterau/effect-document/ooxml` in `formats`. A table whose first row is all text is taken to have a header, though Word seldom says so. Tables without a caption are told apart by the start of their first row, which `untitledTableLabel` now receives.

### Patch Changes

- 99bb99f: `detectFile` and `readFile` read the file inside the step, so their `AbortSignal` also stops the read. A file the browser can't read now rejects with a `StepError` instead of the browser's own error.
- Updated dependencies [d90a6b7]
- Updated dependencies [f04fd56]
- Updated dependencies [d49938d]
- Updated dependencies [181bae5]
- Updated dependencies [16e445f]
- Updated dependencies [f62d75e]
- Updated dependencies [f04fd56]
- Updated dependencies [522e6a5]
- Updated dependencies [ef16081]
- Updated dependencies [ab456d2]
  - @thomasfosterau/components@0.14.0

## 0.13.2

### Patch Changes

- Updated dependencies [21c8442]
  - @thomasfosterau/components@0.13.2

## 0.13.1

### Patch Changes

- Updated dependencies [75846c7]
  - @thomasfosterau/components@0.13.1

## 0.13.0

### Patch Changes

- Updated dependencies [9db40f1]
- Updated dependencies [1b350d8]
- Updated dependencies [df12a1e]
- Updated dependencies [8b84b74]
  - @thomasfosterau/components@0.13.0

## 0.12.0

### Patch Changes

- Updated dependencies [99b80bd]
- Updated dependencies [b3ddbdb]
- Updated dependencies [d266baf]
- Updated dependencies [30864c3]
- Updated dependencies [08f1d76]
- Updated dependencies [20747e9]
- Updated dependencies [0567637]
- Updated dependencies [492019a]
- Updated dependencies [d11c7e7]
- Updated dependencies [ec421b8]
- Updated dependencies [cbb9f2b]
- Updated dependencies [e882bb1]
  - @thomasfosterau/components@0.12.0

## 0.11.1

### Patch Changes

- Updated dependencies [4835365]
  - @thomasfosterau/components@0.11.1

## 0.11.0

### Patch Changes

- Updated dependencies [112cc6a]
  - @thomasfosterau/components@0.11.0

## 0.10.1

### Patch Changes

- Updated dependencies [54a22bc]
  - @thomasfosterau/components@0.10.1

## 0.10.0

### Patch Changes

- Updated dependencies [7c1846b]
- Updated dependencies [c144765]
- Updated dependencies [5575722]
- Updated dependencies [5891860]
- Updated dependencies [73d5fde]
- Updated dependencies [a3b2638]
- Updated dependencies [f092fd7]
- Updated dependencies [f93cd7e]
- Updated dependencies [d781d96]
- Updated dependencies [f6c266b]
- Updated dependencies [35a657d]
- Updated dependencies [0dd3c74]
- Updated dependencies [b959abf]
- Updated dependencies [1eeef8b]
- Updated dependencies [6cd1dd8]
- Updated dependencies [bfeb7b8]
- Updated dependencies [3101a72]
- Updated dependencies [76712a6]
- Updated dependencies [b4ec1f4]
- Updated dependencies [85584df]
- Updated dependencies [1ff4727]
- Updated dependencies [0abde45]
  - @thomasfosterau/components@0.10.0

## 0.2.2

### Patch Changes

- Updated dependencies [843b0fc]
- Updated dependencies [3cd48b0]
- Updated dependencies [939729d]
- Updated dependencies [be4c516]
- Updated dependencies [15de1e9]
- Updated dependencies [1125916]
- Updated dependencies [e5d8835]
- Updated dependencies [84ad6e7]
- Updated dependencies [82fdcc7]
- Updated dependencies [4631608]
- Updated dependencies [992085c]
- Updated dependencies [bb3c792]
- Updated dependencies [214aff8]
- Updated dependencies [5270597]
- Updated dependencies [3f039d2]
- Updated dependencies [15865e1]
- Updated dependencies [ddfb2e4]
- Updated dependencies [ffd1785]
- Updated dependencies [8cb0529]
- Updated dependencies [a80e518]
- Updated dependencies [c8e4a0b]
- Updated dependencies [64efd1e]
- Updated dependencies [589b688]
- Updated dependencies [296948b]
- Updated dependencies [9c95ba7]
- Updated dependencies [9d80cae]
- Updated dependencies [ee1ef27]
- Updated dependencies [37f128d]
- Updated dependencies [8274dfd]
- Updated dependencies [550d0f6]
- Updated dependencies [134dcaf]
- Updated dependencies [fe26462]
- Updated dependencies [0d4049f]
- Updated dependencies [d004630]
- Updated dependencies [fbfae62]
- Updated dependencies [5cd6e39]
- Updated dependencies [0af9dd8]
- Updated dependencies [0764a10]
- Updated dependencies [5c8b0b5]
- Updated dependencies [2ea6165]
- Updated dependencies [503ef48]
- Updated dependencies [2451869]
- Updated dependencies [94d57d2]
- Updated dependencies [b38742b]
- Updated dependencies [284fa8f]
- Updated dependencies [8d777d9]
- Updated dependencies [b517d40]
- Updated dependencies [b56855b]
- Updated dependencies [91705d7]
- Updated dependencies [9b23609]
- Updated dependencies [63572c4]
- Updated dependencies [45489fa]
- Updated dependencies [d29e4e8]
- Updated dependencies [5b1033d]
- Updated dependencies [0025cdf]
- Updated dependencies [706440e]
- Updated dependencies [b199a62]
- Updated dependencies [2e00a32]
  - @thomasfosterau/components@0.9.0

## 0.2.1

### Patch Changes

- Updated dependencies [b7a1ba7]
- Updated dependencies [9c69ac6]
  - @thomasfosterau/components@0.8.0

## 0.2.0

### Minor Changes

- ff8415c: `@thomasfosterau/components` is now a required peer (`^` the minor released alongside) instead of an exact-version dependency. Apps no longer get a second, nested copy of the library, so `getComponentsContext()` inside a map or the import mapper reads the context the app set. Add `@thomasfosterau/components` to your app's dependencies if it isn't there already.
- 5a1dff7: `ImportMapper` gains a read options step between choosing the file and matching its columns: `ImportReadOptions`, a new step component, sets whether the table's first row is the header and how many rows above it to skip, with a live preview of the first rows and an announced count of the rows to import. It works for every source, a CSV's table and a workbook's sheet alike; an app that passes `Xlsx.format` from `@thomasfosterau/effect-document/ooxml` can import any sheet of an Excel workbook.

  Breaking: the header checkbox moves from `ImportFieldMap` to `ImportReadOptions`, so `ImportFieldMap` no longer takes `headerRowLabel` and its `read` is no longer bindable. `ImportMapper` takes `readOptionsLabel` (the new step's name) and `readOptionsProps`.

- 5f86a1e: `ImportFormat` takes an optional reader factory, `readerWith`, such as `{ ...Csv.format, readerWith: Csv.makeCsvReader }`. For a format with one, `ImportReadOptions` offers the text encoding (detected by default), the separator (the format's own, comma, semicolon or tab), the quote, ragged rows (on by default) and type inference, and previews each change on a bounded read of `previewRows` records (`ImportMapper`'s new `previewRows`, 200 by default). Going on reads the whole file with them, and `result.spec.source` records the `encoding` and `readerOptions`. A format without a factory reads as before. A failed read now shows the reader's reason rather than an empty one.

  `ImportReadOptions` takes `source`, a bindable `reader` and copy for the new controls; `ImportMapper` takes `readFailedMessage` and `noTableMessage`; `ImportFile` gains `reader` and `encoding`. New exports from `./svelte`: `defaultReaderChoice` and the types `ImportReader`, `ImportReaderOptions`, `ImportDialect`, `ReaderChoice`, `SeparatorChoice` and `QuoteChoice`.

### Patch Changes

- Updated dependencies [56601cd]
- Updated dependencies [c79891e]
- Updated dependencies [6905c5d]
- Updated dependencies [e9a4df3]
- Updated dependencies [8e9d718]
- Updated dependencies [2197c46]
- Updated dependencies [505b1a6]
- Updated dependencies [c426332]
  - @thomasfosterau/components@0.7.0

## 0.1.1

### Patch Changes

- Updated dependencies [60670af]
- Updated dependencies [f1a2f2a]
- Updated dependencies [d4fe23c]
- Updated dependencies [6cd7761]
- Updated dependencies [9c8af3a]
- Updated dependencies [a6ad4a8]
- Updated dependencies [ae9b7d7]
- Updated dependencies [2e354e6]
- Updated dependencies [59f1c28]
- Updated dependencies [3271f8f]
- Updated dependencies [f8aa21b]
- Updated dependencies [d3c1666]
- Updated dependencies [fdcbd27]
- Updated dependencies [0a82fb5]
- Updated dependencies [b50db11]
- Updated dependencies [dd5319f]
- Updated dependencies [a51fdeb]
- Updated dependencies [b2e8ee9]
- Updated dependencies [684d819]
- Updated dependencies [d01e05d]
- Updated dependencies [39364aa]
- Updated dependencies [ea3cdab]
- Updated dependencies [f824a20]
- Updated dependencies [2c817b2]
- Updated dependencies [e222d5a]
- Updated dependencies [f32fec3]
- Updated dependencies [342cd03]
- Updated dependencies [34c468a]
- Updated dependencies [3b92866]
- Updated dependencies [9a6b27d]
- Updated dependencies [4c70d14]
- Updated dependencies [49b5920]
- Updated dependencies [2969546]
- Updated dependencies [b2eb1fa]
- Updated dependencies [30844df]
- Updated dependencies [e421d3c]
- Updated dependencies [c62be79]
- Updated dependencies [00db84b]
- Updated dependencies [0e8b534]
- Updated dependencies [13c721d]
- Updated dependencies [4624c8c]
- Updated dependencies [ce73d7c]
- Updated dependencies [a5ba176]
- Updated dependencies [e6c8bf1]
- Updated dependencies [3ec1235]
- Updated dependencies [0c8f554]
- Updated dependencies [c86fc94]
- Updated dependencies [d92e77e]
- Updated dependencies [66faf09]
- Updated dependencies [eea1462]
- Updated dependencies [cf78de2]
- Updated dependencies [1a298e1]
- Updated dependencies [dda5946]
- Updated dependencies [d60320a]
- Updated dependencies [ccf4b05]
  - @thomasfosterau/components@0.6.0

## 0.1.0

### Minor Changes

- 1aa2c67: First release of the data import mapper (#139). The `.` entry is the headless core: `importTarget` and its JSON descriptor, the versioned `ImportSpec` Schema, `applyMapping` (the `column`, `constant` and `skip` mappings), the effect-document adapter (`sourceTableFromRegion`, `regionRead`, `findRegion`), and new in this release `suggestMapping` (a column for each field by key, title, alias or a fuzzy match) and `fingerprintOf`. The new `./svelte` entry is the UI: `ImportMapper`, which takes a user from a CSV or TSV file to the target's records in three steps, and its steps `ImportSource`, `ImportFieldMap` and `ImportSubmit`, with `invalidRows` (`'block'`, `'exclude'` or `'allow'`) deciding what rows the Schema rejects do.

### Patch Changes

- Updated dependencies [dfaf918]
- Updated dependencies [a8e4098]
- Updated dependencies [89ba5de]
- Updated dependencies [72bf89d]
- Updated dependencies [2690757]
- Updated dependencies [532a1e8]
- Updated dependencies [330879b]
- Updated dependencies [c58b512]
- Updated dependencies [e3ab0d1]
- Updated dependencies [26046a3]
- Updated dependencies [f335320]
- Updated dependencies [9c1a899]
  - @thomasfosterau/components@0.5.0
