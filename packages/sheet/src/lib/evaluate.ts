import type { Node } from './formula.ts';
import type { Address } from './reference.ts';
import {
  CellError,
  DateValue,
  isError,
  toBoolean,
  toNumber,
  toText,
  type CellValue,
} from './value.ts';

/** How a formula reads the sheet: a cell off the sheet is `#REF!`. */
export type Lookup = (address: Address) => CellValue;

type Grid = readonly (readonly CellValue[])[];
type Result = CellValue | Grid;

const isGrid = (value: Result): value is Grid => Array.isArray(value);

export function evaluate(node: Node, get: Lookup): CellValue {
  const result = evaluateNode(node, get);
  if (!isGrid(result)) {
    return result;
  }
  // A bare range in a cell shows its first value, as a single-cell spill would.
  return result.length === 1 && result[0]?.length === 1
    ? (result[0][0] ?? null)
    : new CellError('#VALUE!');
}

function evaluateNode(node: Node, get: Lookup): Result {
  switch (node.kind) {
    case 'value':
      return node.value;
    case 'ref':
      return get(node.address);
    case 'range': {
      const rows: CellValue[][] = [];
      for (let row = node.range.start.row; row <= node.range.end.row; row++) {
        const cells: CellValue[] = [];
        for (let column = node.range.start.column; column <= node.range.end.column; column++) {
          cells.push(get({ row, column }));
        }
        rows.push(cells);
      }
      return rows;
    }
    case 'unary':
      return unary(node.op, scalar(evaluateNode(node.operand, get)));
    case 'binary':
      return binaryOp(
        node.op,
        scalar(evaluateNode(node.left, get)),
        scalar(evaluateNode(node.right, get)),
      );
    case 'call':
      return call(node.name, node.args, get);
  }
}

const scalar = (value: Result): CellValue =>
  isGrid(value)
    ? value.length === 1 && value[0]?.length === 1
      ? (value[0][0] ?? null)
      : new CellError('#VALUE!')
    : value;

function unary(op: string, value: CellValue): CellValue {
  const number = toNumber(value);
  if (isError(number)) {
    return number;
  }
  return op === '-' ? -number : op === '%' ? number / 100 : number;
}

function arithmetic(op: string, a: number, b: number): CellValue {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
    case '/':
      return b === 0 ? new CellError('#DIV/0!') : a / b;
    default: {
      const power = a ** b;
      return Number.isFinite(power) ? power : new CellError('#NUM!');
    }
  }
}

function binaryOp(op: string, left: CellValue, right: CellValue): CellValue {
  if (isError(left)) {
    return left;
  }
  if (isError(right)) {
    return right;
  }
  if (op === '&') {
    const start = toText(left);
    const end = toText(right);
    return isError(start) ? start : isError(end) ? end : start + end;
  }
  if (['=', '<>', '<', '>', '<=', '>='].includes(op)) {
    const order = compare(left, right);
    return (
      {
        '=': order === 0,
        '<>': order !== 0,
        '<': order < 0,
        '>': order > 0,
        '<=': order <= 0,
        '>=': order >= 0,
      }[op] ?? false
    );
  }
  const a = toNumber(left);
  const b = toNumber(right);
  return isError(a) ? a : isError(b) ? b : arithmetic(op, a, b);
}

const rank = (value: CellValue): number =>
  typeof value === 'string' ? 1 : typeof value === 'boolean' ? 2 : 0;

/** Orders values as spreadsheets do: numbers before text before booleans; text ignores case; empty matches 0 or "". */
function compare(a: CellValue, b: CellValue): number {
  const left =
    a === null ? (typeof b === 'string' ? '' : 0) : a instanceof DateValue ? a.serial : a;
  const right =
    b === null ? (typeof a === 'string' ? '' : 0) : b instanceof DateValue ? b.serial : b;
  if (rank(left) !== rank(right)) {
    return rank(left) - rank(right);
  }
  if (typeof left === 'string' && typeof right === 'string') {
    return left.localeCompare(right, undefined, { sensitivity: 'accent' });
  }
  return Number(left) - Number(right);
}

/**
 * Every argument's values, with whether each came from a range (ranges skip what isn't a number).
 *
 * @yields Each value, in argument order, ranges row by row.
 */
function* values(
  args: readonly Node[],
  get: Lookup,
): Generator<{ value: CellValue; fromRange: boolean }> {
  for (const arg of args) {
    const result = evaluateNode(arg, get);
    if (isGrid(result)) {
      for (const value of result.flat()) {
        yield { value, fromRange: true };
      }
    } else {
      yield { value: result, fromRange: false };
    }
  }
}

function numbers(args: readonly Node[], get: Lookup): number[] | CellError {
  const found: number[] = [];
  for (const { value, fromRange } of values(args, get)) {
    if (isError(value)) {
      return value;
    }
    if (fromRange && typeof value !== 'number' && !(value instanceof DateValue)) {
      continue;
    }
    const number = toNumber(value);
    if (isError(number)) {
      return number;
    }
    found.push(number);
  }
  return found;
}

function booleans(args: readonly Node[], get: Lookup): boolean[] | CellError {
  const found: boolean[] = [];
  for (const { value, fromRange } of values(args, get)) {
    if (fromRange && (value === null || typeof value === 'string')) {
      continue;
    }
    const boolean = toBoolean(value);
    if (isError(boolean)) {
      return boolean;
    }
    found.push(boolean);
  }
  return found;
}

const withNumbers = (
  args: readonly Node[],
  get: Lookup,
  reduce: (all: number[]) => CellValue,
): CellValue => {
  const all = numbers(args, get);
  return isError(all) ? all : reduce(all);
};

const argument = (args: readonly Node[], index: number, get: Lookup): CellValue => {
  const node = args[index];
  return node ? scalar(evaluateNode(node, get)) : null;
};

const numberArgument = (args: readonly Node[], index: number, get: Lookup): number | CellError =>
  toNumber(argument(args, index, get));

/** Rounds half away from zero, as spreadsheets do. */
function round(value: number, digits: number): number {
  const factor = 10 ** Math.trunc(digits);
  // Fifteen significant digits, as spreadsheets keep, so 1.005 * 100 is 100.5 and not 100.49999999999999.
  return (
    (Math.sign(value) * Math.round(Number((Math.abs(value) * factor).toPrecision(15)))) / factor
  );
}

const notFound = (): CellError => new CellError('#N/A');

function xlookup(args: readonly Node[], get: Lookup, wanted: CellValue, keys: Grid): CellValue {
  const returns = args[2] ? evaluateNode(args[2], get) : null;
  if (!isGrid(returns)) {
    return new CellError('#VALUE!');
  }
  const index = keys.flat().findIndex((key) => compare(key, wanted) === 0);
  if (index !== -1) {
    return returns.flat()[index] ?? notFound();
  }
  return args[3] ? argument(args, 3, get) : notFound();
}

/** The row VLOOKUP lands on: an exact match, or with `approximate` the last key at or below `wanted` in a sorted column. */
function lookupRow(table: Grid, wanted: CellValue, approximate: boolean): number {
  let match = -1;
  for (const [index, row] of table.entries()) {
    const order = compare(row[0] ?? null, wanted);
    if (order === 0) {
      return index;
    }
    if (approximate && order > 0) {
      break;
    }
    if (approximate) {
      match = index;
    }
  }
  return match;
}

function vlookup(args: readonly Node[], get: Lookup, wanted: CellValue, table: Grid): CellValue {
  const column = numberArgument(args, 2, get);
  if (isError(column)) {
    return column;
  }
  if (column < 1 || column > (table[0]?.length ?? 0)) {
    return new CellError('#REF!');
  }
  const approximate = args[3] ? toBoolean(argument(args, 3, get)) : true;
  if (isError(approximate)) {
    return approximate;
  }
  const match = lookupRow(table, wanted, approximate);
  return match === -1 ? notFound() : (table[match]?.[Math.trunc(column) - 1] ?? null);
}

const lookup =
  (vertical: boolean): Fn =>
  (args, get) => {
    const wanted = argument(args, 0, get);
    if (isError(wanted)) {
      return wanted;
    }
    const table = args[1] ? evaluateNode(args[1], get) : null;
    if (!isGrid(table)) {
      return new CellError('#VALUE!');
    }
    return vertical ? vlookup(args, get, wanted, table) : xlookup(args, get, wanted, table);
  };

type Fn = (args: readonly Node[], get: Lookup) => CellValue;

const sum = (all: number[]): number => all.reduce((total, n) => total + n, 0);

const logic =
  (every: boolean): Fn =>
  (args, get) => {
    const all = booleans(args, get);
    if (isError(all)) {
      return all;
    }
    if (all.length === 0) {
      return new CellError('#VALUE!');
    }
    return every ? all.every(Boolean) : all.some(Boolean);
  };

const counts = ({ value, fromRange }: { value: CellValue; fromRange: boolean }): boolean =>
  fromRange
    ? typeof value === 'number' || value instanceof DateValue
    : !isError(toNumber(value)) && value !== null;

function concat(args: readonly Node[], get: Lookup): CellValue {
  let text = '';
  for (const { value } of values(args, get)) {
    const part = toText(value);
    if (isError(part)) {
      return part;
    }
    text += part;
  }
  return text;
}

/** The functions formulas may call, by name. */
const FUNCTIONS: Readonly<Record<string, Fn>> = {
  SUM: (args, get) => withNumbers(args, get, sum),
  AVERAGE: (args, get) =>
    withNumbers(args, get, (all) =>
      all.length === 0 ? new CellError('#DIV/0!') : sum(all) / all.length,
    ),
  MIN: (args, get) => withNumbers(args, get, (all) => (all.length === 0 ? 0 : Math.min(...all))),
  MAX: (args, get) => withNumbers(args, get, (all) => (all.length === 0 ? 0 : Math.max(...all))),
  COUNT: (args, get) => [...values(args, get)].filter(counts).length,
  COUNTA: (args, get) =>
    [...values(args, get)].filter(({ value }) => value !== null && value !== '').length,
  IF: (args, get) => {
    const condition = toBoolean(argument(args, 0, get));
    if (isError(condition)) {
      return condition;
    }
    if (condition) {
      return argument(args, 1, get);
    }
    return args[2] ? argument(args, 2, get) : false;
  },
  AND: logic(true),
  OR: logic(false),
  // Some applications write the constants as calls.
  TRUE: () => true,
  FALSE: () => false,
  NOT: (args, get) => {
    const value = toBoolean(argument(args, 0, get));
    return isError(value) ? value : !value;
  },
  ROUND: (args, get) => {
    const value = numberArgument(args, 0, get);
    const digits = numberArgument(args, 1, get);
    return isError(value) ? value : isError(digits) ? digits : round(value, digits);
  },
  ABS: (args, get) => {
    const value = numberArgument(args, 0, get);
    return isError(value) ? value : Math.abs(value);
  },
  CONCAT: concat,
  TODAY: () => {
    const now = new Date();
    return DateValue.fromParts(now.getFullYear(), now.getMonth() + 1, now.getDate());
  },
  DATE: (args, get) => {
    const [year, month, day] = [0, 1, 2].map((index) => numberArgument(args, index, get));
    const error = [year, month, day].find(isError);
    return error ?? DateValue.fromParts(Number(year), Number(month), Number(day));
  },
  VLOOKUP: lookup(true),
  XLOOKUP: lookup(false),
};

const call = (name: string, args: readonly Node[], get: Lookup): CellValue =>
  (Object.hasOwn(FUNCTIONS, name) ? FUNCTIONS[name] : undefined)?.(args, get) ??
  new CellError('#NAME?');
