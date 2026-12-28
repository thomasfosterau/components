import {
  columnIndex,
  columnName,
  parseAddress,
  rangeOf,
  type Address,
  type CellRange,
} from './reference.ts';
import { CellError, isErrorCode, type CellValue } from './value.ts';

type Token =
  | { readonly kind: 'number'; readonly value: number }
  | { readonly kind: 'string'; readonly value: string }
  | { readonly kind: 'ref'; readonly text: string; readonly start: number }
  | { readonly kind: 'name'; readonly value: string }
  | { readonly kind: 'op'; readonly value: string }
  | { readonly kind: 'error'; readonly value: string };

export type Node =
  | { readonly kind: 'value'; readonly value: CellValue }
  | { readonly kind: 'ref'; readonly address: Address }
  | { readonly kind: 'range'; readonly range: CellRange }
  | { readonly kind: 'unary'; readonly op: string; readonly operand: Node }
  | { readonly kind: 'binary'; readonly op: string; readonly left: Node; readonly right: Node }
  | { readonly kind: 'call'; readonly name: string; readonly args: readonly Node[] };

const refPattern = /^\$?[A-Za-z]{1,3}\$?[1-9]\d{0,6}(?![A-Za-z0-9_(])/;
const namePattern = /^[A-Za-z_][A-Za-z0-9_.]*/;
const numberPattern = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/;
const errorPattern = /^#(?:REF!|DIV\/0!|VALUE!|NAME\?|CIRC!|N\/A|NUM!)/;
const operators = [
  '<=',
  '>=',
  '<>',
  '+',
  '-',
  '*',
  '/',
  '^',
  '&',
  '=',
  '<',
  '>',
  '(',
  ')',
  ',',
  ':',
  '%',
];

class FormulaSyntaxError extends Error {}

/** A `"…"` string at the start of `rest`, with `""` as an escaped quote: its value and length. */
function readString(rest: string): { value: string; length: number } {
  let value = '';
  for (let end = 1; end < rest.length; end++) {
    if (rest[end] !== '"') {
      value += rest[end];
    } else if (rest[end + 1] === '"') {
      value += '"';
      end++;
    } else {
      return { value, length: end + 1 };
    }
  }
  throw new FormulaSyntaxError('unclosed string');
}

/** The token at the start of `rest` (at `index` in the source), and how much of `rest` it took. */
function readToken(rest: string, index: number): { token: Token; length: number } {
  if (rest.startsWith('"')) {
    const { value, length } = readString(rest);
    return { token: { kind: 'string', value }, length };
  }
  const ref = refPattern.exec(rest)?.[0];
  if (ref !== undefined) {
    return { token: { kind: 'ref', text: ref, start: index }, length: ref.length };
  }
  const number = numberPattern.exec(rest)?.[0];
  if (number !== undefined) {
    return { token: { kind: 'number', value: Number(number) }, length: number.length };
  }
  const name = namePattern.exec(rest)?.[0];
  if (name !== undefined) {
    return { token: { kind: 'name', value: name.toUpperCase() }, length: name.length };
  }
  const error = errorPattern.exec(rest)?.[0];
  if (error !== undefined) {
    return { token: { kind: 'error', value: error }, length: error.length };
  }
  const op = operators.find((candidate) => rest.startsWith(candidate));
  if (!op) {
    throw new FormulaSyntaxError(`unexpected ${rest[0] ?? ''}`);
  }
  return { token: { kind: 'op', value: op }, length: op.length };
}

function tokenize(source: string): readonly Token[] {
  const tokens: Token[] = [];
  let index = 0;
  while (index < source.length) {
    const rest = source.slice(index);
    const space = /^\s+/.exec(rest)?.[0];
    if (space === undefined) {
      const { token, length } = readToken(rest, index);
      tokens.push(token);
      index += length;
    } else {
      index += space.length;
    }
  }
  return tokens;
}

const binary: readonly (readonly string[])[] = [
  ['=', '<>', '<', '>', '<=', '>='],
  ['&'],
  ['+', '-'],
  ['*', '/'],
  ['^'],
];

class Parser {
  #index = 0;
  private readonly tokens: readonly Token[];
  constructor(tokens: readonly Token[]) {
    this.tokens = tokens;
  }

  parse(): Node {
    const node = this.#binary(0);
    if (this.#index < this.tokens.length) {
      throw new FormulaSyntaxError('unexpected token');
    }
    return node;
  }

  #peek(): Token | undefined {
    return this.tokens[this.#index];
  }

  #isOp(value: string): boolean {
    const token = this.#peek();
    return token?.kind === 'op' && token.value === value;
  }

  #expect(value: string): void {
    if (!this.#isOp(value)) {
      throw new FormulaSyntaxError(`expected ${value}`);
    }
    this.#index++;
  }

  #binary(level: number): Node {
    if (level >= binary.length) {
      return this.#unary();
    }
    let left = this.#binary(level + 1);
    for (;;) {
      const token = this.#peek();
      if (token?.kind !== 'op' || !binary[level]?.includes(token.value)) {
        return left;
      }
      this.#index++;
      // Operators of equal precedence group left to right, as Excel does —
      // `=2^3^2` is `(2^3)^2`, not `2^(3^2)`.
      const right = this.#binary(level + 1);
      left = { kind: 'binary', op: token.value, left, right };
    }
  }

  #unary(): Node {
    if (this.#isOp('-') || this.#isOp('+')) {
      const op = this.#isOp('-') ? '-' : '+';
      this.#index++;
      return { kind: 'unary', op, operand: this.#unary() };
    }
    let node = this.#primary();
    while (this.#isOp('%')) {
      this.#index++;
      node = { kind: 'unary', op: '%', operand: node };
    }
    return node;
  }

  #primary(): Node {
    const token = this.#peek();
    this.#index++;
    switch (token?.kind) {
      case 'number':
      case 'string':
        return { kind: 'value', value: token.value };
      case 'error':
        return { kind: 'value', value: errorFrom(token.value) };
      case 'ref':
        return this.#reference(token.text);
      case 'name':
        return this.#name(token.value);
      case 'op':
        if (token.value === '(') {
          const node = this.#binary(0);
          this.#expect(')');
          return node;
        }
        break;
      case undefined:
      default:
        break;
    }
    throw new FormulaSyntaxError('unexpected token');
  }

  #reference(text: string): Node {
    const start = parseAddress(text);
    if (!start) {
      throw new FormulaSyntaxError('bad reference');
    }
    if (!this.#isOp(':')) {
      return { kind: 'ref', address: start };
    }
    this.#index++;
    const next = this.#peek();
    const end = next?.kind === 'ref' ? parseAddress(next.text) : undefined;
    if (!end) {
      throw new FormulaSyntaxError('bad range');
    }
    this.#index++;
    return { kind: 'range', range: rangeOf(start, end) };
  }

  #name(name: string): Node {
    if (!this.#isOp('(')) {
      if (name === 'TRUE' || name === 'FALSE') {
        return { kind: 'value', value: name === 'TRUE' };
      }
      return { kind: 'value', value: new CellError('#NAME?') };
    }
    this.#index++;
    const args: Node[] = [];
    if (!this.#isOp(')')) {
      args.push(this.#binary(0));
      while (this.#isOp(',')) {
        this.#index++;
        args.push(this.#binary(0));
      }
    }
    this.#expect(')');
    return { kind: 'call', name, args };
  }
}

const errorFrom = (code: string): CellError => new CellError(isErrorCode(code) ? code : '#NAME?');

/** Parses a formula without its `=`; `undefined` for a syntax error. */
export function tryParseFormula(source: string): Node | undefined {
  try {
    return new Parser(tokenize(source)).parse();
  } catch (error) {
    if (error instanceof FormulaSyntaxError) {
      return undefined;
    }
    throw error;
  }
}

/** Parses a formula without its `=`; a syntax error parses to a `#NAME?` value, as spreadsheets show it. */
export const parseFormula = (source: string): Node =>
  tryParseFormula(source) ?? { kind: 'value', value: new CellError('#NAME?') };

/** `node` with its ranges cut to the sheet, so `A1:A5000` reads only the rows there are; one that starts off it is `#REF!`. */
export function clipRanges(
  node: Node,
  size: { readonly rows: number; readonly columns: number },
): Node {
  switch (node.kind) {
    case 'range': {
      const { start, end } = node.range;
      return start.row >= size.rows || start.column >= size.columns
        ? { kind: 'value', value: new CellError('#REF!') }
        : {
            kind: 'range',
            range: {
              start,
              end: {
                row: Math.min(end.row, size.rows - 1),
                column: Math.min(end.column, size.columns - 1),
              },
            },
          };
    }
    case 'unary':
      return { ...node, operand: clipRanges(node.operand, size) };
    case 'binary':
      return { ...node, left: clipRanges(node.left, size), right: clipRanges(node.right, size) };
    case 'call':
      return { ...node, args: node.args.map((arg) => clipRanges(arg, size)) };
    case 'value':
    case 'ref':
    default:
      return node;
  }
}

/** The cells and ranges a formula reads. */
export function precedents(node: Node): readonly (Address | CellRange)[] {
  switch (node.kind) {
    case 'ref':
      return [node.address];
    case 'range':
      return [node.range];
    case 'unary':
      return precedents(node.operand);
    case 'binary':
      return [...precedents(node.left), ...precedents(node.right)];
    case 'call':
      return node.args.flatMap(precedents);
    case 'value':
      return [];
  }
}

/**
 * Moves a formula's relative references by `rows` and `columns`, as filling
 * or pasting it elsewhere does; `$` keeps a row or column where it is. A
 * reference moved off the sheet becomes `#REF!`.
 */
export function shiftFormula(source: string, rows: number, columns: number): string {
  let tokens: readonly Token[];
  try {
    tokens = tokenize(source);
  } catch {
    return source;
  }
  let result = '';
  let last = 0;
  for (const token of tokens) {
    if (token.kind !== 'ref') {
      continue;
    }
    const match = /^(\$?)([A-Za-z]+)(\$?)(\d+)$/.exec(token.text);
    if (!match) {
      continue;
    }
    const [, fixColumn = '', letters = '', fixRow = '', digits = ''] = match;
    const column = fixColumn ? columnIndex(letters) : columnIndex(letters) + columns;
    const row = fixRow ? Number(digits) - 1 : Number(digits) - 1 + rows;
    result += source.slice(last, token.start);
    result +=
      column < 0 || row < 0 ? '#REF!' : `${fixColumn}${columnName(column)}${fixRow}${row + 1}`;
    last = token.start + token.text.length;
  }
  return result + source.slice(last);
}
