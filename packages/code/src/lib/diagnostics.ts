import type { Diagnostic } from '@codemirror/lint';

export type { Diagnostic };

/** Where diagnostics come from: called with the text after edits settle, and aborted when it changes again. */
export type LintSource = (
  text: string,
  signal: AbortSignal,
) => Promise<readonly Diagnostic[]> | readonly Diagnostic[];

/** The 1-based line of `pos` in `text`. */
export const lineAt = (text: string, pos: number): number =>
  text.slice(0, Math.max(0, pos)).split('\n').length;

/** The default count of problems, said politely after linting settles. */
export const defaultDiagnosticsLabel = (count: number): string =>
  count === 0 ? 'No problems' : count === 1 ? '1 problem' : `${count} problems`;

/** The default name of one problem in the list under the editor. */
export const defaultDiagnosticLabel = (diagnostic: Diagnostic, line: number): string =>
  `${diagnostic.message} (line ${line})`;

/** Whether any diagnostic is an error. */
export const hasErrors = (diagnostics: readonly Diagnostic[]): boolean =>
  diagnostics.some((diagnostic) => diagnostic.severity === 'error');
