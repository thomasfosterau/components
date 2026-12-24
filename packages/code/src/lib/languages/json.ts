import { json as jsonLanguage } from '@codemirror/lang-json';
import type { Extension } from '@codemirror/state';
import type { Diagnostic, LintSource } from '../diagnostics.ts';

/** JSON highlighting, folding and indentation; GeoJSON and chart specs are JSON too. */
export const json = (): Extension => jsonLanguage();

/** The offset in `text` that a `JSON.parse` error message points at, in any engine's wording. */
function errorOffset(text: string, message: string): number {
  const position = /at position (\d+)/.exec(message);
  if (position?.[1] !== undefined) return Number(position[1]);
  const lineColumn = /line (\d+) column (\d+)/.exec(message);
  if (lineColumn?.[1] !== undefined && lineColumn[2] !== undefined) {
    const lines = text.split('\n').slice(0, Number(lineColumn[1]) - 1);
    return lines.reduce((sum, line) => sum + line.length + 1, 0) + Number(lineColumn[2]) - 1;
  }
  return text.length;
}

/** The part of a `JSON.parse` message worth showing: no "JSON.parse:" prefix, no position. */
const errorMessage = (message: string): string =>
  message
    .replace(/^JSON\.parse: /, '')
    .replace(/ (in JSON )?at (position \d+|line \d+ column \d+).*$/, '')
    .replace(/^./, (first) => first.toUpperCase());

/** A `lint` source for JSON syntax: the first parse error, at its position. Empty text is no error. */
export const jsonSyntax: LintSource = (text) => {
  if (text.trim() === '') return [];
  try {
    JSON.parse(text);
    return [];
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const from = Math.min(errorOffset(text, message), text.length);
    const diagnostic: Diagnostic = {
      from,
      to: Math.min(from + 1, text.length),
      severity: 'error',
      message: errorMessage(message),
    };
    return [diagnostic];
  }
};
