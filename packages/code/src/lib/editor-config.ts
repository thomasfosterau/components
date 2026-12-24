import { indentWithTab } from '@codemirror/commands';
import { foldGutter } from '@codemirror/language';
import { lintGutter, linter } from '@codemirror/lint';
import { EditorState, type Extension } from '@codemirror/state';
import {
  highlightActiveLineGutter,
  keymap,
  lineNumbers as lineNumberGutter,
} from '@codemirror/view';
import type { Diagnostic, LintSource } from './diagnostics.ts';
import { editorRows } from './theme.ts';

/** Runs `source` after edits, aborting the previous run, and reports what it found. */
const lintExtension = (
  source: LintSource,
  delay: number,
  onDiagnostics: (found: readonly Diagnostic[]) => void,
): Extension => {
  let running: AbortController | undefined;
  return linter(
    async (editor) => {
      running?.abort();
      const controller = new AbortController();
      running = controller;
      const found = await source(editor.state.doc.toString(), controller.signal);
      if (controller.signal.aborted) return [];
      onDiagnostics(found);
      return [...found];
    },
    { delay },
  );
};

export interface EditorOptions {
  readonly lineNumbers: boolean;
  readonly tabIndents: boolean;
  readonly language: Extension | undefined;
  readonly lint: LintSource | undefined;
  readonly lintDelay: number;
  readonly readonly: boolean;
  readonly rows: readonly [number, number];
  readonly extensions: readonly Extension[];
  readonly onDiagnostics: (found: readonly Diagnostic[]) => void;
}

/** The extensions that follow the component's props, reconfigured when they change. */
export const editorConfiguration = (options: EditorOptions): Extension => [
  options.lineNumbers ? [lineNumberGutter(), highlightActiveLineGutter(), foldGutter()] : [],
  keymap.of(options.tabIndents ? [indentWithTab] : []),
  options.language ?? [],
  options.lint === undefined
    ? []
    : [lintExtension(options.lint, options.lintDelay, options.onDiagnostics), lintGutter()],
  EditorState.readOnly.of(options.readonly),
  editorRows(options.rows),
  ...options.extensions,
];

export interface TextboxState {
  readonly id: string;
  readonly labelId?: string | undefined;
  readonly label?: string | undefined;
  readonly description: string;
  readonly invalid: boolean;
  readonly required?: boolean | undefined;
  readonly readonly?: boolean | undefined;
}

const accessibleName = ({ labelId, label }: TextboxState): Record<string, string> => {
  if (labelId !== undefined && labelId !== '') return { 'aria-labelledby': labelId };
  return label === undefined ? {} : { 'aria-label': label };
};

/** The ARIA attributes CodeMirror's content element carries: a name, a description and state. */
export const textboxAttributes = (state: TextboxState): Record<string, string> => {
  const flags = Object.entries({
    'aria-invalid': state.invalid,
    'aria-required': state.required === true,
    'aria-readonly': state.readonly === true,
  }).filter(([, on]) => on);
  return {
    id: state.id,
    ...accessibleName(state),
    ...(state.description === '' ? {} : { 'aria-describedby': state.description }),
    ...Object.fromEntries(flags.map(([key]) => [key, 'true'])),
  };
};
