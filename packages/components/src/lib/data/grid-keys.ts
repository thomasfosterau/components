/**
 * The keyboard arithmetic behind an editing `DataGrid` (the APG Grid pattern).
 *
 * The grid is a matrix of cells: row 0 is the header row, rows 1… are the
 * body rows on screen, and every column on screen (the selection column
 * included) is one column. Every key the pattern defines resolves to a move
 * over that matrix or to a switch between navigation and edit mode; the
 * functions below are those resolutions, pure, so they are unit-testable
 * without a DOM and `EditableGrid.svelte` only wires events to them.
 *
 * @module
 */

import type { Direction } from '../context.svelte.ts';
import { clamp } from '../internal/clamp.ts';

/** A cell of the grid: 0-based row (0 is the header row) and column. */
export interface GridPoint {
  readonly row: number;
  readonly col: number;
}

/** The size of the grid on screen, and how far Page Up / Page Down move. */
export interface GridBounds {
  /** Rows, the header row included. */
  readonly rows: number;
  readonly cols: number;
  /** Rows Page Up / Page Down move by. */
  readonly page: number;
}

/** What a key does to a grid in edit mode. */
export type GridEditKey = 'commit-down' | 'commit-next' | 'commit-previous' | 'cancel';

/** How a key in navigation mode starts editing: in place, by typing over the value, or opening a select. */
export type GridEditStart = 'edit' | 'type' | 'open';

/** The modifier state and key of a keyboard event, as the functions here read it. */
export interface GridKeyEvent {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
}

/** `at`, moved inside `bounds` — for a grid that shrank under the active cell. */
export function clampPoint(at: GridPoint, bounds: GridBounds): GridPoint {
  return { row: clamp(at.row, 0, bounds.rows - 1), col: clamp(at.col, 0, bounds.cols - 1) };
}

type Move = (at: GridPoint, bounds: GridBounds) => GridPoint;

const plainMoves: Record<string, Move> = {
  ArrowUp: (at) => ({ row: at.row - 1, col: at.col }),
  ArrowDown: (at) => ({ row: at.row + 1, col: at.col }),
  ArrowLeft: (at) => ({ row: at.row, col: at.col - 1 }),
  ArrowRight: (at) => ({ row: at.row, col: at.col + 1 }),
  Home: (at) => ({ row: at.row, col: 0 }),
  End: (at, bounds) => ({ row: at.row, col: bounds.cols - 1 }),
  PageUp: (at, bounds) => ({ row: at.row - bounds.page, col: at.col }),
  PageDown: (at, bounds) => ({ row: at.row + bounds.page, col: at.col }),
};

const controlMoves: Record<string, Move> = {
  Home: () => ({ row: 0, col: 0 }),
  End: (_, bounds) => ({ row: bounds.rows - 1, col: bounds.cols - 1 }),
};

/** In RTL the columns run right to left, so Left and Right swap. */
const mirrored: Record<string, string> = { ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft' };

/**
 * Where a navigation-mode key moves the active cell, or `undefined` for a
 * key that is not a move. Moves stop at the edges rather than wrapping, as
 * the APG grid does.
 */
export function gridMove(
  event: GridKeyEvent,
  at: GridPoint,
  bounds: GridBounds,
  dir: Direction = 'ltr',
): GridPoint | undefined {
  if (event.altKey) return undefined;
  const control = event.ctrlKey || event.metaKey;
  const key = dir === 'rtl' ? (mirrored[event.key] ?? event.key) : event.key;
  const move = control ? controlMoves[key] : plainMoves[key];
  return move === undefined ? undefined : clampPoint(move(at, bounds), bounds);
}

/** Whether a key would type a character: one character, no command modifier. */
export function isPrintableKey(event: GridKeyEvent): boolean {
  return (
    event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey
  );
}

/** How a navigation-mode key starts editing the active cell, if it does. */
export function gridEditStart(event: GridKeyEvent): GridEditStart | undefined {
  if (event.key === 'Enter' || event.key === 'F2') return 'edit';
  if (event.altKey && event.key === 'ArrowDown') return 'open';
  return isPrintableKey(event) ? 'type' : undefined;
}

/** What an undo key does: undo the last committed edit, or redo the last undone one. */
export type GridHistoryKey = 'undo' | 'redo';

/**
 * Whether a navigation-mode key is undo (Ctrl/⌘+Z) or redo (Ctrl/⌘+Shift+Z,
 * or Ctrl+Y). Edit mode leaves these to the editor's own control.
 */
export function gridHistoryKey(event: GridKeyEvent): GridHistoryKey | undefined {
  if (event.altKey || !(event.ctrlKey || event.metaKey)) return undefined;
  const key = event.key.toLowerCase();
  if (key === 'z') return event.shiftKey ? 'redo' : 'undo';
  return key === 'y' && event.ctrlKey && !event.shiftKey ? 'redo' : undefined;
}

/** What an edit-mode key does, if anything: commit and move, or cancel. */
export function gridEditKey(event: GridKeyEvent): GridEditKey | undefined {
  if (event.key === 'Escape') return 'cancel';
  if (event.key === 'Tab') return event.shiftKey ? 'commit-previous' : 'commit-next';
  if (event.key === 'Enter' && !event.shiftKey && !event.altKey) return 'commit-down';
  return undefined;
}

/**
 * Where focus goes after a commit: down a row for Enter, the next or
 * previous cell in reading order for Tab / Shift+Tab (wrapping between body
 * rows, never into the header). At the grid's edge it stays put.
 */
export function pointAfterCommit(key: GridEditKey, at: GridPoint, bounds: GridBounds): GridPoint {
  if (key === 'commit-down') return clampPoint({ row: at.row + 1, col: at.col }, bounds);
  if (key === 'commit-next') {
    if (at.col < bounds.cols - 1) return { row: at.row, col: at.col + 1 };
    return at.row < bounds.rows - 1 ? { row: at.row + 1, col: 0 } : at;
  }
  if (key === 'commit-previous') {
    if (at.col > 0) return { row: at.row, col: at.col - 1 };
    return at.row > 1 ? { row: at.row - 1, col: bounds.cols - 1 } : at;
  }
  return at;
}

/** A rectangle of cells, inclusive: what Shift+arrows select. */
export interface GridRange {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
}

/** The rectangle with `anchor` and `at` at opposite corners. */
export const gridRange = (anchor: GridPoint, at: GridPoint): GridRange => ({
  top: Math.min(anchor.row, at.row),
  bottom: Math.max(anchor.row, at.row),
  left: Math.min(anchor.col, at.col),
  right: Math.max(anchor.col, at.col),
});

/** Whether `point` is inside `range`. */
export const inGridRange = (range: GridRange, point: GridPoint): boolean =>
  point.row >= range.top &&
  point.row <= range.bottom &&
  point.col >= range.left &&
  point.col <= range.right;

/** Whether `range` covers more than one cell. */
export const isMultiCell = (range: GridRange): boolean =>
  range.bottom > range.top || range.right > range.left;

/**
 * Whether a navigation-mode key extends the selected range rather than
 * moving: Shift with an arrow, Home, End, Page Up or Page Down, and no
 * Ctrl, ⌘ or Alt.
 */
export const extendsRange = (event: GridKeyEvent): boolean =>
  event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && event.key in plainMoves;

/** A range's points, row by row. */
export function rangePoints(range: GridRange): GridPoint[][] {
  const lines: GridPoint[][] = [];
  for (let row = range.top; row <= range.bottom; row++) {
    const line: GridPoint[] = [];
    for (let col = range.left; col <= range.right; col++) line.push({ row, col });
    lines.push(line);
  }
  return lines;
}

/**
 * Where a pasted block lands from `corner` (the selected range, or the active
 * cell's): every cell of `corner` for a single value, else the block's own
 * shape from its top-left.
 */
export function pasteArea(
  block: readonly (readonly string[])[],
  single: boolean,
  corner: GridRange,
): GridRange {
  if (single) return corner;
  const width = Math.max(...block.map((line) => line.length));
  return {
    top: corner.top,
    left: corner.left,
    bottom: corner.top + block.length - 1,
    right: corner.left + width - 1,
  };
}

/** What a block puts in the cell at `offset` from its area's corner: a single value fills them all. */
export const pastedText = (
  block: readonly (readonly string[])[],
  single: boolean,
  offset: GridPoint,
): string | undefined => (single ? block[0]?.[0] : block[offset.row]?.[offset.col]);
