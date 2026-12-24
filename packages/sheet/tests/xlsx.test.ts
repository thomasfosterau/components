import {
  bytes,
  cell,
  contentToBytes,
  document,
  narrow,
  worksheet,
  type RowCell,
} from '@thomasfosterau/effect-document';
import { makeXlsxReader, makeXlsxWriter, Xlsx } from '@thomasfosterau/effect-document/ooxml/xlsx';
import * as Effect from 'effect/Effect';
import * as Option from 'effect/Option';
import { describe, expect, test } from 'vite-plus/test';
import { createSheet } from '../src/lib/model.ts';
import { CellError, DateValue } from '../src/lib/value.ts';
import { fromXLSX, readXLSX, toXLSX, XLSXError } from '../src/lib/xlsx.ts';

/** A workbook as another application would write it. */
const workbook = async (
  sheets: Readonly<Record<string, readonly (readonly RowCell[])[]>>,
): Promise<Uint8Array> => {
  const blocks = Object.entries(sheets).map(([name, rows]) => worksheet(name, rows));
  const content = await Effect.runPromise(
    makeXlsxWriter().write(narrow(document(blocks), Xlsx).document),
  );
  return contentToBytes(content);
};

/** The cells `data` holds, as another application would read them. */
const cellsIn = async (data: Uint8Array) => {
  const { blocks } = await Effect.runPromise(makeXlsxReader().read(bytes(data)));
  return blocks.flatMap((block) =>
    block._tag === 'Worksheet'
      ? block.rows.flatMap((row) => ('cells' in row ? row.cells : row))
      : [],
  );
};

const code = (value: unknown) => (value instanceof CellError ? value.code : value);

describe('reading', () => {
  test('formulas recalculate, whatever result the file holds', async () => {
    const sheet = await fromXLSX(await workbook({ Costs: [[2, 3, cell.formula('A1*B1', 999)]] }));
    expect(sheet.formula('C1')).toBe('=A1*B1');
    expect(sheet.get('C1')).toBe(6);
    expect(sheet.canUndo).toBe(false);
  });

  test('text that looks like something else stays text', async () => {
    const texts = ['007', 'TRUE', '=1+1', "'quoted", ' padded ', 'plain'];
    const sheet = await fromXLSX(await workbook({ Sheet1: [texts] }));
    expect(['A1', 'B1', 'C1', 'D1', 'E1', 'F1'].map((ref) => sheet.get(ref))).toEqual(texts);
  });

  test('dates are dates, and one with a time keeps it as a serial number', async () => {
    const day = new Date(Date.UTC(2024, 1, 29));
    const noon = new Date(Date.UTC(2024, 1, 29, 12));
    const sheet = await fromXLSX(await workbook({ Sheet1: [[cell.date(day), cell.date(noon)]] }));
    expect(sheet.get('A1')).toEqual(DateValue.fromParts(2024, 2, 29));
    expect(sheet.get('B1')).toBe(45351.5);
  });

  test('booleans and errors keep their type', async () => {
    const sheet = await fromXLSX(
      await workbook({
        Sheet1: [[true, cell.error('#N/A'), cell.formula('B1'), cell.formula('NOT(TRUE())')]],
      }),
    );
    expect(sheet.get('A1')).toBe(true);
    expect(code(sheet.get('C1'))).toBe('#N/A');
    expect(sheet.get('D1')).toBe(false);
  });

  test('a formula the engine lacks is #NAME?, and keeps its text', async () => {
    const sheet = await fromXLSX(
      await workbook({
        Sheet1: [[cell.formula('_xlfn.TEXTJOIN(",",TRUE,B1)', 'a'), cell.formula('Other!A1', 1)]],
      }),
    );
    expect(sheet.formula('A1')).toBe('=_xlfn.TEXTJOIN(",",TRUE,B1)');
    expect(code(sheet.get('A1'))).toBe('#NAME?');
    expect(code(sheet.get('B1'))).toBe('#NAME?');
  });

  test('the prefix on newer functions the engine has goes, except inside text', async () => {
    const sheet = await fromXLSX(
      await workbook({ Sheet1: [[cell.formula('_xlfn.CONCAT("_xlfn.CONCAT(",1)', '')]] }),
    );
    expect(sheet.formula('A1')).toBe('=CONCAT("_xlfn.CONCAT(",1)');
    expect(sheet.get('A1')).toBe('_xlfn.CONCAT(1');
  });

  test('a sheet is large enough for its data and the empty cells its formulas read', async () => {
    const data = await workbook({
      Sheet1: [[1, cell.formula('SUM(A1:A1048576)'), cell.formula('F9')], [2]],
    });
    const sheet = await fromXLSX(data, { rows: 1, columns: 1 });
    expect([sheet.rows, sheet.columns]).toEqual([9, 6]);
    expect(sheet.get('B1')).toBe(3);
    expect(sheet.get('C1')).toBeNull();
  });

  test('worksheets are listed in order, and one opens by name', async () => {
    const data = await workbook({ First: [['a']], Second: [['b']] });
    const worksheets = await readXLSX(new Blob([new Uint8Array(data)]));
    expect(worksheets.map(({ name }) => name)).toEqual(['First', 'Second']);
    expect(worksheets[1]?.open().get('A1')).toBe('b');
    expect((await fromXLSX(data)).get('A1')).toBe('a');
    expect((await fromXLSX(data, { worksheet: 'Second' })).get('A1')).toBe('b');
    await expect(fromXLSX(data, { worksheet: 'Third' })).rejects.toHaveProperty(
      'code',
      'noWorksheet',
    );
  });

  test('a file that is no workbook, or a stopped read, rejects', async () => {
    const error = await fromXLSX(new TextEncoder().encode('a,b')).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(XLSXError);
    expect(error).toHaveProperty('code', 'unreadable');
    await expect(
      fromXLSX(await workbook({ A: [] }), { signal: AbortSignal.abort() }),
    ).rejects.toHaveProperty('name', 'AbortError');
  });
});

describe('writing', () => {
  test('values, formulas and their results survive a round trip', async () => {
    const cells = {
      A1: "'007",
      B1: '1.5',
      C1: 'TRUE',
      D1: '=DATE(2024,2,29)',
      E1: '=#N/A',
      B3: '=XLOOKUP("x",A5:A6,B5:B6,"none")',
      C3: '=B1*2',
      ZZ40: 'far',
    };
    const sheet = await fromXLSX(await toXLSX(createSheet({ rows: 50, columns: 800, cells })));
    expect(Object.fromEntries(Object.keys(cells).map((ref) => [ref, sheet.input(ref)]))).toEqual(
      cells,
    );
  });

  test('a formula is written with its value, and newer functions with their prefix', async () => {
    const data = await toXLSX(
      createSheet({ cells: { A1: 4, B1: '=A1*2', C1: '=concat(A1, "b")' } }),
    );
    const cells = await cellsIn(data);
    expect(cells).toMatchObject([
      4,
      { formula: 'A1*2', result: Option.some(8) },
      { formula: '_xlfn.CONCAT(A1, "b")', result: Option.some('4b') },
    ]);
  });

  test('a formula no spreadsheet could read is written as text', async () => {
    const cells = {
      A1: '=SUM(',
      B1: '=Gone!A1',
      C1: '=Costs!A1+1',
      D1: "='My sheet'!B:B",
      E1: '=E1',
      F1: '=IFS(A1,1)',
    };
    const other = createSheet({ cells: { A1: 1 } });
    const written = await cellsIn(
      await toXLSX([
        { name: 'My sheet', sheet: createSheet({ cells }) },
        { name: 'costs', sheet: other },
      ]),
    );
    expect(written.slice(0, 6)).toMatchObject([
      '=SUM(',
      '=Gone!A1',
      { formula: 'Costs!A1+1' },
      { formula: "'My sheet'!B:B" },
      { formula: 'E1', result: Option.none() },
      { formula: 'IFS(A1,1)', result: Option.none() },
    ]);
  });
});
