import { describe, expect, test } from 'vite-plus/test';
import { shiftFormula } from '../src/lib/formula.ts';
import { fromCSV, toCSV } from '../src/lib/csv.ts';
import { createSheet } from '../src/lib/model.ts';
import {
  columnIndex,
  columnName,
  formatRange,
  parseAddress,
  parseRange,
} from '../src/lib/reference.ts';
import { CellError, DateValue } from '../src/lib/value.ts';

const code = (value: unknown): string | undefined =>
  value instanceof CellError ? value.code : undefined;

describe('references', () => {
  test('column letters round-trip past Z', () => {
    for (const [index, name] of [
      [0, 'A'],
      [25, 'Z'],
      [26, 'AA'],
      [701, 'ZZ'],
      [702, 'AAA'],
    ] as const) {
      expect(columnName(index)).toBe(name);
      expect(columnIndex(name)).toBe(index);
    }
  });

  test('addresses and ranges parse with or without $, and normalise their corners', () => {
    expect(parseAddress('$b$2')).toEqual({ row: 1, column: 1 });
    expect(parseAddress('B0')).toBeUndefined();
    expect(parseAddress('2B')).toBeUndefined();
    expect(
      formatRange(
        parseRange('D10:B2') ?? { start: { row: 0, column: 0 }, end: { row: 0, column: 0 } },
      ),
    ).toBe('B2:D10');
    expect(parseRange('A1:B2:C3')).toBeUndefined();
  });
});

describe('entries', () => {
  test('numbers, booleans, text and quoted text', () => {
    const sheet = createSheet({ cells: { A1: '12.5', A2: 'true', A3: 'Basil', A4: "'42", A5: 7 } });
    expect(sheet.get('A1')).toBe(12.5);
    expect(sheet.get('A2')).toBe(true);
    expect(sheet.get('A3')).toBe('Basil');
    expect(sheet.get('A4')).toBe('42');
    expect(sheet.get('A5')).toBe(7);
    expect(sheet.get('A6')).toBeNull();
    expect(code(sheet.get('AA1'))).toBe('#REF!');
  });

  test('a range past the edge of the sheet reads the cells there are', () => {
    const sheet = createSheet({
      rows: 3,
      cells: { A1: 1, A2: 2, B1: '=SUM(A1:A1048576)', C1: '=SUM(A9:A10)' },
    });
    expect(sheet.get('B1')).toBe(3);
    expect(sheet.formula('B1')).toBe('=SUM(A1:A1048576)');
    expect(code(sheet.get('C1'))).toBe('#REF!');
  });
});

describe('formulas', () => {
  const sheet = createSheet({
    cells: {
      A1: 'Seed',
      B1: 'Packets',
      C1: 'Price',
      A2: 'Basil',
      B2: 3,
      C2: 2.5,
      A3: 'Garlic',
      B3: 2,
      C3: 4,
      A4: 'Kale',
      B4: 'n/a',
      C4: 3,
    },
  });
  const value = (formula: string): unknown => {
    sheet.set('E1', formula);
    return sheet.get('E1');
  };

  test('arithmetic follows precedence, with right-associative powers and percentages', () => {
    expect(value('=1+2*3')).toBe(7);
    expect(value('=(1+2)*3')).toBe(9);
    expect(value('=2^3^2')).toBe(512);
    expect(value('=-2^2')).toBe(4);
    expect(value('=50%*B2')).toBe(1.5);
    expect(value('=B2*C2')).toBe(7.5);
    expect(code(value('=1/0'))).toBe('#DIV/0!');
    expect(code(value('=A2+1'))).toBe('#VALUE!');
    expect(value('="a"&B2&TRUE')).toBe('a3TRUE');
  });

  test('comparisons ignore case and rank numbers below text', () => {
    expect(value('=A2="basil"')).toBe(true);
    expect(value('=B2<"1"')).toBe(true);
    expect(value('=B2<>3')).toBe(false);
    expect(value('=Z9=0')).toBe(true);
  });

  test('aggregates skip text in ranges but not in arguments', () => {
    expect(value('=SUM(B2:B4)')).toBe(5);
    expect(value('=AVERAGE(C2:C4)')).toBeCloseTo(3.1667, 3);
    expect(value('=MIN(C2:C4)')).toBe(2.5);
    expect(value('=MAX(C2:C4, 10)')).toBe(10);
    expect(value('=COUNT(B1:B4)')).toBe(2);
    expect(value('=COUNTA(B1:B4)')).toBe(4);
    expect(code(value('=SUM(B2, "x")'))).toBe('#VALUE!');
    expect(code(value('=AVERAGE(Z1:Z3)'))).toBe('#DIV/0!');
  });

  test('logic, rounding and text', () => {
    expect(value('=IF(B2>2, "many", "few")')).toBe('many');
    expect(value('=IF(B3>2, "many")')).toBe(false);
    expect(value('=AND(B2>1, C2>1)')).toBe(true);
    expect(value('=OR(B2>5, C2>5)')).toBe(false);
    expect(value('=NOT(B2=3)')).toBe(false);
    expect(value('=ROUND(2.5, 0)')).toBe(3);
    expect(value('=ROUND(-2.5, 0)')).toBe(-3);
    expect(value('=ROUND(1.005, 2)')).toBe(1.01);
    expect(value('=ABS(-4)')).toBe(4);
    expect(value('=CONCAT(A2:A3, "!")')).toBe('BasilGarlic!');
  });

  test('dates are serial numbers that show as dates', () => {
    const date = value('=DATE(2026, 12, 24)');
    expect(date).toBeInstanceOf(DateValue);
    expect(date instanceof DateValue && date.toDate().toISOString().slice(0, 10)).toBe(
      '2026-12-24',
    );
    expect(value('=DATE(2026, 12, 25)-DATE(2026, 12, 24)')).toBe(1);
    expect(value('=TODAY()')).toBeInstanceOf(DateValue);
  });

  test('lookups, exact and approximate', () => {
    expect(value('=VLOOKUP("garlic", A2:C4, 3, FALSE)')).toBe(4);
    expect(code(value('=VLOOKUP("leek", A2:C4, 3, FALSE)'))).toBe('#N/A');
    expect(code(value('=VLOOKUP("kale", A2:C4, 4, FALSE)'))).toBe('#REF!');
    expect(value('=VLOOKUP(2.9, C2:C4, 1)')).toBe(2.5);
    expect(value('=XLOOKUP("Kale", A2:A4, C2:C4)')).toBe(3);
    expect(value('=XLOOKUP("Leek", A2:A4, C2:C4, "none")')).toBe('none');
  });

  test('unknown names and bad syntax are #NAME?', () => {
    expect(code(value('=NOPE(1)'))).toBe('#NAME?');
    expect(code(value('=1+'))).toBe('#NAME?');
    expect(code(value('=basil'))).toBe('#NAME?');
    expect(code(value('="open'))).toBe('#NAME?');
  });
});

describe('recalculation', () => {
  test('dependents recalculate in order when a precedent changes', () => {
    const sheet = createSheet({ cells: { A1: 1, A2: '=A1*2', A3: '=A2+A1', A4: '=SUM(A1:A3)' } });
    expect(sheet.get('A4')).toBe(6);
    sheet.set('A1', 10);
    expect([sheet.get('A2'), sheet.get('A3'), sheet.get('A4')]).toEqual([20, 30, 60]);
  });

  test('a long chain recalculates without recursion', () => {
    const cells: Record<string, string | number> = { A1: 1 };
    for (let row = 2; row <= 5000; row++) {
      cells[`A${row}`] = `=A${row - 1}+1`;
    }
    const sheet = createSheet({ rows: 5000, columns: 1, cells });
    expect(sheet.get('A5000')).toBe(5000);
    sheet.set('A1', 0);
    expect(sheet.get('A5000')).toBe(4999);
  });

  test('a cycle shows #CIRC! and clears once it is broken', () => {
    const sheet = createSheet({ cells: { A1: '=B1+1', B1: '=A1+1', C1: '=A1' } });
    expect([sheet.get('A1'), sheet.get('B1'), sheet.get('C1')].map(code)).toEqual([
      '#CIRC!',
      '#CIRC!',
      '#CIRC!',
    ]);
    sheet.set('B1', 5);
    expect([sheet.get('A1'), sheet.get('C1')]).toEqual([6, 6]);
    expect(code(createSheet({ cells: { A1: '=A1' } }).get('A1'))).toBe('#CIRC!');
  });

  test('errors pass on to the formulas that read them', () => {
    const sheet = createSheet({ cells: { A1: '=1/0', A2: '=A1+1' } });
    expect(code(sheet.get('A2'))).toBe('#DIV/0!');
  });
});

describe('history', () => {
  test('undo and redo restore whole changes, and a new change clears redo', () => {
    const sheet = createSheet({ cells: { A1: 1, B1: '=A1*2' } });
    const reported: string[][] = [];
    sheet.subscribe((changes) => reported.push(changes.map(({ ref, after }) => `${ref}=${after}`)));
    sheet.setMany([
      ['A1', 5],
      ['A2', 'x'],
    ]);
    expect(sheet.get('B1')).toBe(10);
    sheet.undo();
    expect([sheet.get('A1'), sheet.get('A2'), sheet.get('B1')]).toEqual([1, null, 2]);
    expect(sheet.canRedo).toBe(true);
    sheet.redo();
    expect(sheet.get('B1')).toBe(10);
    sheet.undo();
    sheet.set('C1', 3);
    expect(sheet.canRedo).toBe(false);
    expect(reported).toEqual([
      ['A1=5', 'A2=x'],
      ['A1=1', 'A2='],
      ['A1=5', 'A2=x'],
      ['A1=1', 'A2='],
      ['C1=3'],
    ]);
  });

  test('an unchanged entry is no change', () => {
    const sheet = createSheet({ cells: { A1: 1 } });
    expect(sheet.set('A1', '1')).toEqual([]);
    expect(sheet.canUndo).toBe(false);
  });
});

test('shiftFormula moves relative references and keeps $ ones', () => {
  expect(shiftFormula('SUM(B2:B10)*$C$1+C$2+$D3', 1, 1)).toBe('SUM(C3:C11)*$C$1+D$2+$D4');
  expect(shiftFormula('A1+"A1"', 2, 0)).toBe('A3+"A1"');
  expect(shiftFormula('A1', -1, 0)).toBe('#REF!');
  expect(shiftFormula('LOG10(A1)', 1, 0)).toBe('LOG10(A2)');
});

describe('CSV', () => {
  test('reads quoted fields as typed, and writes values or formulas back', () => {
    const sheet = fromCSV('Item,Cost\r\n"Leek, large",3\n"Say ""hi""",=B2*2\n');
    expect(sheet.get('A2')).toBe('Leek, large');
    expect(sheet.get('A3')).toBe('Say "hi"');
    expect(sheet.get('B3')).toBe(6);
    expect(sheet.extent()).toEqual({ row: 2, column: 1 });

    expect(toCSV(sheet)).toBe('Item,Cost\r\n"Leek, large",3\r\n"Say ""hi""",6');
    expect(toCSV(sheet, { formulas: true, delimiter: ';' })).toBe(
      'Item;Cost\r\nLeek, large;3\r\n"Say ""hi""";=B2*2',
    );
    expect(
      toCSV(sheet, { range: { start: { row: 1, column: 1 }, end: { row: 2, column: 1 } } }),
    ).toBe('3\r\n6');
  });

  test('an empty sheet has no extent and writes nothing', () => {
    const sheet = createSheet({ rows: 3, columns: 3 });
    expect(sheet.extent()).toBeUndefined();
    expect(toCSV(sheet)).toBe('');
  });

  test('error literals and parentheses parse in formulas', () => {
    const sheet = createSheet({ rows: 2, columns: 2, cells: { A1: '=#N/A', B1: '=(1+2)*3' } });
    expect(code(sheet.get('A1'))).toBe('#N/A');
    expect(sheet.get('B1')).toBe(9);
    expect(code(createSheet({ rows: 1, columns: 1, cells: { A1: '=(1+2' } }).get('A1'))).toBe(
      '#NAME?',
    );
  });
});
