# @thomasfosterau/components-sheet

An accessible spreadsheet for Svelte 5: a virtualised grid of values and formulas with a name box and formula bar, keyboard and pointer selection, clipboard, fill, undo, CSV and XLSX.

It is its own package so that an application with no spreadsheet doesn't ship the formula engine. It has no third-party dependencies, except that the optional `/xlsx` entry has [peers of its own](https://github.com/thomasfosterau/components/blob/trunk/packages/sheet/docs/sheet.md#xlsx).

## Install

```sh
pnpm add @thomasfosterau/components-sheet
```

Add this package's `dist/` to Tailwind's `@source` beside the core library's. Formulas, keys and the accessibility model are in the [guide](https://github.com/thomasfosterau/components/blob/trunk/packages/sheet/docs/sheet.md).

## Example

```svelte
<script lang="ts">
  import { Sheet, createSheet } from '@thomasfosterau/components-sheet';

  const sheet = createSheet({
    rows: 50,
    columns: 6,
    cells: {
      A1: 'Item',
      B1: 'Cost',
      A2: 'Seeds',
      B2: 12,
      A3: 'Compost',
      B3: 18,
      A4: 'Total',
      B4: '=SUM(B2:B3)',
    },
  });
</script>

<Sheet {sheet} label="Garden budget" class="h-96" />
```

## Exports

| Export | What it is |
| --- | --- |
| `Sheet` | The grid. Props and ARIA are in its doc comment. |
| `createSheet`, `SheetModel` | A sheet's cells, formulas and undo history, independent of any view |
| `fromCSV`, `toCSV` | CSV (or any delimiter) in and out |
| `CellError`, `DateValue`, `CellValue`, `ErrorCode` | Cell values |
| `parseAddress`, `formatAddress`, `parseRange`, `formatRange`, `columnName` | `A1` references |
| `CellChange`, `SheetOptions`, `ExportOptions`, `SheetLabels`, `Address`, `CellRange` | Types |

From `@thomasfosterau/components-sheet/xlsx`:

| Export | What it is |
| --- | --- |
| `fromXLSX`, `readXLSX` | A sheet from an Excel workbook, or its list of worksheets to pick from |
| `toXLSX` | One or more sheets as a workbook |
| `XLSXError` | Why a workbook couldn't be read or written |
| `XLSXErrorCode`, `XLSXWorksheet`, `XLSXReadOptions`, `XLSXImportOptions`, `XLSXWriteOptions` | Types |
