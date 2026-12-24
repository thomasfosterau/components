import type { Address } from './reference.ts';

/** What a key pressed on the grid (not while editing) asks for. */
export type GridAction =
  | { readonly kind: 'move'; readonly to: Address; readonly extend: boolean }
  | { readonly kind: 'edit' }
  | { readonly kind: 'type'; readonly text: string }
  | { readonly kind: 'clear' }
  | { readonly kind: 'select-all' }
  | { readonly kind: 'fill-down' }
  | { readonly kind: 'fill-right' }
  | { readonly kind: 'undo' }
  | { readonly kind: 'redo' }
  | { readonly kind: 'resize'; readonly by: number };

export interface GridPosition {
  readonly active: Address;
  readonly rows: number;
  readonly columns: number;
  /** Rows a page key moves. */
  readonly page: number;
  /** Whether a cell holds an entry, for Ctrl+arrow's jump to the edge of the data. */
  readonly filled: (address: Address) => boolean;
}

const steps: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

const clampTo = ({ rows, columns }: GridPosition, { row, column }: Address): Address => ({
  row: Math.min(rows - 1, Math.max(0, row)),
  column: Math.min(columns - 1, Math.max(0, column)),
});

/**
 * Where Ctrl+arrow lands, as in spreadsheets: along a run of filled cells to
 * its last one; otherwise to the next filled cell; otherwise to the edge.
 */
export function dataEdge(
  position: GridPosition,
  [dRow, dColumn]: readonly [number, number],
): Address {
  const inside = ({ row, column }: Address): boolean =>
    row >= 0 && column >= 0 && row < position.rows && column < position.columns;
  const next = (address: Address): Address => ({
    row: address.row + dRow,
    column: address.column + dColumn,
  });
  let current = position.active;
  if (!inside(next(current))) {
    return current;
  }
  if (position.filled(current) && position.filled(next(current))) {
    while (inside(next(current)) && position.filled(next(current))) {
      current = next(current);
    }
    return current;
  }
  current = next(current);
  while (inside(next(current)) && !position.filled(current)) {
    current = next(current);
  }
  return current;
}

const modifierActions: Readonly<Record<string, (shift: boolean) => GridAction>> = {
  a: () => ({ kind: 'select-all' }),
  d: () => ({ kind: 'fill-down' }),
  r: () => ({ kind: 'fill-right' }),
  z: (shift) => ({ kind: shift ? 'redo' : 'undo' }),
  y: () => ({ kind: 'redo' }),
};

/** An arrow key: Alt+Shift resizes the column, Ctrl jumps to the edge of the data. */
function arrowAction(
  event: KeyboardEvent,
  position: GridPosition,
  step: readonly [number, number],
): GridAction | undefined {
  if (event.altKey) {
    return event.shiftKey && step[1] !== 0 ? { kind: 'resize', by: step[1] * 8 } : undefined;
  }
  const { active } = position;
  const to =
    event.ctrlKey || event.metaKey
      ? dataEdge(position, step)
      : { row: active.row + step[0], column: active.column + step[1] };
  return { kind: 'move', to: clampTo(position, to), extend: event.shiftKey };
}

/** Where Home, End, the page keys and Enter move to, and whether they extend the selection. */
function jumpTarget(
  event: KeyboardEvent,
  { active, rows, columns, page }: GridPosition,
): { to: Address; extend: boolean } | undefined {
  const mod = event.ctrlKey || event.metaKey;
  const extend = event.shiftKey;
  switch (event.key) {
    case 'Home':
      return { to: { row: mod ? 0 : active.row, column: 0 }, extend };
    case 'End':
      return { to: { row: mod ? rows - 1 : active.row, column: columns - 1 }, extend };
    case 'PageDown':
      return { to: { row: active.row + page, column: active.column }, extend };
    case 'PageUp':
      return { to: { row: active.row - page, column: active.column }, extend };
    case 'Enter':
      return { to: { row: active.row + (extend ? -1 : 1), column: active.column }, extend: false };
    default:
      return undefined;
  }
}

/** Keys that act without a modifier and type nothing: F2, Delete and Backspace. */
const plainActions: Readonly<Record<string, GridAction>> = {
  F2: { kind: 'edit' },
  Delete: { kind: 'clear' },
  Backspace: { kind: 'clear' },
};

/** The action for a key on the grid, or `undefined` to leave the key to the browser. */
export function gridAction(event: KeyboardEvent, position: GridPosition): GridAction | undefined {
  const step = steps[event.key];
  if (step) {
    return arrowAction(event, position, step);
  }
  const jump = jumpTarget(event, position);
  if (jump) {
    return { kind: 'move', to: clampTo(position, jump.to), extend: jump.extend };
  }
  if (Object.hasOwn(plainActions, event.key)) {
    return plainActions[event.key];
  }
  if (event.altKey) {
    return undefined;
  }
  if (event.ctrlKey || event.metaKey) {
    const key = event.key.toLowerCase();
    return Object.hasOwn(modifierActions, key) ? modifierActions[key]?.(event.shiftKey) : undefined;
  }
  return event.key.length === 1 ? { kind: 'type', text: event.key } : undefined;
}

/** What a key in a cell's editor asks for: commit and move by a step, cancel, or nothing (the key edits). */
export function editorAction(
  event: KeyboardEvent,
  mode: 'enter' | 'edit',
): { readonly commit: Address } | 'cancel' | undefined {
  if (event.key === 'Escape') {
    return 'cancel';
  }
  if (event.key === 'Enter' && !event.altKey) {
    return { commit: { row: event.shiftKey ? -1 : 1, column: 0 } };
  }
  if (event.key === 'Tab') {
    return { commit: { row: 0, column: event.shiftKey ? -1 : 1 } };
  }
  const step = steps[event.key];
  return mode === 'enter' && step && !event.shiftKey
    ? { commit: { row: step[0], column: step[1] } }
    : undefined;
}
