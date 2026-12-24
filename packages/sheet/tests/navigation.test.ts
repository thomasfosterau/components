import { describe, expect, test } from 'vite-plus/test';
import { dataEdge, gridAction, type GridPosition } from '../src/lib/keys.ts';
import { offsetsOf, reveal, visibleSpan } from '../src/lib/layout.ts';

const filledCells = new Set(['0,2', '0,3', '0,4', '0,7']);
const position = (row: number, column: number): GridPosition => ({
  active: { row, column },
  rows: 10,
  columns: 10,
  page: 5,
  filled: ({ row: r, column: c }) => filledCells.has(`${r},${c}`),
});

describe('dataEdge', () => {
  test('runs to the end of a filled run, then jumps to the next entry, then to the edge', () => {
    expect(dataEdge(position(0, 2), [0, 1])).toEqual({ row: 0, column: 4 });
    expect(dataEdge(position(0, 4), [0, 1])).toEqual({ row: 0, column: 7 });
    expect(dataEdge(position(0, 7), [0, 1])).toEqual({ row: 0, column: 9 });
    expect(dataEdge(position(0, 0), [0, 1])).toEqual({ row: 0, column: 2 });
    expect(dataEdge(position(0, 9), [0, 1])).toEqual({ row: 0, column: 9 });
  });
});

const press = (key: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', { key, ...init });

describe('gridAction', () => {
  test('clamps moves to the sheet and keeps Shift as an extension', () => {
    expect(gridAction(press('ArrowUp'), position(0, 0))).toEqual({
      kind: 'move',
      to: { row: 0, column: 0 },
      extend: false,
    });
    expect(gridAction(press('PageDown', { shiftKey: true }), position(7, 1))).toEqual({
      kind: 'move',
      to: { row: 9, column: 1 },
      extend: true,
    });
  });

  test('Enter moves without extending, Shift+Enter moves up', () => {
    expect(gridAction(press('Enter', { shiftKey: true }), position(3, 3))).toEqual({
      kind: 'move',
      to: { row: 2, column: 3 },
      extend: false,
    });
  });

  test('Alt+Shift+arrows resize, Ctrl shortcuts map to commands, printable keys start typing', () => {
    expect(
      gridAction(press('ArrowLeft', { altKey: true, shiftKey: true }), position(0, 0)),
    ).toEqual({
      kind: 'resize',
      by: -8,
    });
    expect(gridAction(press('z', { ctrlKey: true, shiftKey: true }), position(0, 0))).toEqual({
      kind: 'redo',
    });
    expect(gridAction(press('d', { metaKey: true }), position(0, 0))).toEqual({
      kind: 'fill-down',
    });
    expect(gridAction(press('c', { ctrlKey: true }), position(0, 0))).toBeUndefined();
    expect(gridAction(press('='), position(0, 0))).toEqual({ kind: 'type', text: '=' });
    expect(gridAction(press('Tab'), position(0, 0))).toBeUndefined();
  });
});

describe('layout', () => {
  const offsets = offsetsOf(Array.from({ length: 100 }, () => 20));

  test('draws only the rows in view, with overscan, after the frozen ones', () => {
    expect(visibleSpan(offsets, 1, 0, 100)).toEqual({ first: 1, end: 8 });
    expect(visibleSpan(offsets, 1, 400, 100)).toEqual({ first: 19, end: 28 });
    expect(visibleSpan(offsets, 100, 0, 100)).toEqual({ first: 100, end: 100 });
  });

  test('reveal scrolls only as far as it must, and never for a frozen row', () => {
    expect(reveal(offsets, 1, 0, 300, 100)).toBe(300);
    expect(reveal(offsets, 1, 50, 0, 100)).toBe(920);
    expect(reveal(offsets, 1, 10, 300, 100)).toBe(180);
    expect(reveal(offsets, 1, 18, 300, 100)).toBe(300);
  });
});
