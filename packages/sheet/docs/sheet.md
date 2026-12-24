# Sheet

## The model

`createSheet({ rows, columns, cells })` makes a `SheetModel`. It holds every cell's input and value and recalculates on each change, so the model works without a view: on a server, in a test, or behind two grids at once.

- `set(ref, input)` takes what a person would type: `=` starts a formula, a leading `'` keeps text as text, `TRUE` / `FALSE` are booleans and anything numeric is a number. `setMany` sets several cells as one undo step.
- `get(ref)` is the value, `input(ref)` what was typed and `formula(ref)` the formula, if any.
- `undo()` / `redo()` step through history; `subscribe(listener)` hears every change as a list of `CellChange`s.
- A formula's dependents recalculate in dependency order. A formula in a cycle shows `#CIRC!` instead of looping.

## Formulas

Operators: `+ - * / ^`, `&` (join text), `%`, and the comparisons `= <> < <= > >=`. References are `A1`, ranges `A1:B10`, and `$` pins a row or column when a formula is filled or pasted.

Functions: `SUM`, `AVERAGE`, `MIN`, `MAX`, `COUNT`, `COUNTA`, `IF`, `AND`, `OR`, `NOT`, `ROUND`, `ABS`, `CONCAT`, `TODAY`, `DATE`, `VLOOKUP` and `XLOOKUP`. An unknown function or a syntax error is `#NAME?`; dividing by zero is `#DIV/0!`; a reference off the sheet is `#REF!`, though a range that starts on it reads the cells there are (`SUM(A1:A5000)` on a sheet of 100 rows). Errors pass on to the formulas that read them.

Dates are serial numbers counted from 30 December 1899, as other spreadsheets count them, and display in the viewer's locale (`locales`).

## Keyboard

| Keys | What they do |
| --- | --- |
| Arrows, Home, End, Page Up / Down | Move; with Shift, extend the selection |
| Ctrl + arrows, Ctrl + Home / End | Jump to the edge of the data, or to the sheet's first or last cell |
| Typing, Enter, F2 | Type over the cell, or edit it; Enter commits and moves down, Tab right, Escape cancels |
| Delete, Backspace | Clear the selection |
| Ctrl + C / X / V | Copy, cut and paste tab-separated text, so ranges move to and from other spreadsheets |
| Ctrl + D / R | Fill down or right, shifting references |
| Ctrl + Z, Ctrl + Shift + Z or Ctrl + Y | Undo, redo |
| Ctrl + A | Select the whole sheet |
| Alt + Shift + Left / Right | Narrow or widen the column |

The name box takes a reference or a range and selects it on Enter.

## Accessibility

- The grid is an ARIA `grid` that keeps focus and points at the active cell with `aria-activedescendant`, so it is one tab stop. `aria-rowcount` and `aria-colcount` give the sheet's whole size while only the cells in view are drawn.
- Each cell's description is its reference and its formula, so a screen reader hears what the cell computes as well as its value.
- Error values are named in words ("Division by zero") rather than read as punctuation.
- Selection changes and commits are announced in a status message ("B2 to D2 selected, 3 cells", "D2: 20").
- Frozen rows and columns (`frozen`, one header row by default) stay in view as the sheet scrolls.
- Every string is a prop (`labels`).

## CSV

`toCSV(sheet, { formulas, delimiter, range })` writes values, or formulas with `formulas: true`. `fromCSV(text, { delimiter, rows, columns })` reads quoted fields and embedded newlines, and sizes the sheet to fit the data, never smaller than `rows` × `columns` (100 × 26 by default). Cells read from CSV are parsed as typed input, so `=` starts a formula.

## XLSX

`@thomasfosterau/components-sheet/xlsx` reads and writes Excel workbooks. It is a separate entry because it needs three optional peers, which the rest of the package never loads:

```sh
pnpm add effect @thomasfosterau/effect-document @thomasfosterau/effect-parse
```

```ts
import { fromXLSX, readXLSX, toXLSX } from '@thomasfosterau/components-sheet/xlsx';

const sheet = await fromXLSX(file); // a File, Blob, ArrayBuffer or Uint8Array

// Or let the user pick a worksheet.
const worksheets = await readXLSX(file);
const second = worksheets[1]?.open();

const data = await toXLSX(sheet, { name: 'Budget' });
const workbook = await toXLSX([
  { name: 'Budget', sheet },
  { name: 'Costs', sheet: costs },
]);
```

- `fromXLSX` opens the first worksheet that isn't hidden, or the one named by `worksheet`. `readXLSX` lists them all as `{ name, hidden, open() }`. Both size a sheet to fit its data, never smaller than `rows` × `columns` (100 × 26 by default).
- Each takes an `AbortSignal` as `signal`, and rejects with an `XLSXError`: its `message` is an English sentence for the user, and its `code` (`unreadable`, `encrypted`, `tooLarge`, `noWorksheet` or `unwritable`) is for wording your own.
- Values and formulas are kept, and formulas are recalculated here. A formula this engine lacks (another function, or a reference to another worksheet) shows `#NAME?` but keeps its text, and is written back unchanged.
- A date without a time becomes a `DATE(…)` formula and is written back as a date. One with a time is its serial number.
- `toXLSX` writes each formula with its value. A formula Excel couldn't read, such as `=SUM(` or a reference to a worksheet that isn't in the workbook, is written as text, because Excel calls a file that holds one damaged.
- Styles, number formats, column widths, merged cells and comments aren't kept.
