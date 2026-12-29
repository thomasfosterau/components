<!-- @component
A code field on CodeMirror 6: highlighting for the `language` given, line numbers, bracket matching, and `lint` diagnostics shown in place and listed under it. Takes a `FormField`'s `FieldControl` by spread.
-->
<!--
  CodeEditor — CodeMirror's content element is the textbox (`role="textbox"`,
  `aria-multiline`); this component names and describes it through
  `contentAttributes`, since a `<label for>` can't reach a contenteditable.

  No keyboard trap: with `tabIndents`, Tab indents, and Escape then Tab
  leaves (CodeMirror's tab-focus mode), which the description says. Without
  it, Tab leaves at once.

  Diagnostics show as a wavy underline and a gutter marker, and as a list
  under the editor whose buttons move the cursor to the problem. Their count
  is a polite status, updated when linting settles. Before hydration (and
  without JavaScript) it is a plain `<textarea>` with the same name.
-->
<script lang="ts">
  import { autocompletion, closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
  import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
  import { bracketMatching, indentOnInput } from '@codemirror/language';
  import { lintKeymap } from '@codemirror/lint';
  import { highlightSelectionMatches, searchKeymap } from '@codemirror/search';
  import { Compartment, EditorState, type Extension } from '@codemirror/state';
  import { drawSelection, EditorView, highlightActiveLine, keymap } from '@codemirror/view';
  import { editorConfiguration, textboxAttributes } from './editor-config.ts';
  import { onMount } from 'svelte';
  import DiagnosticList from './DiagnosticList.svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import {
    defaultDiagnosticLabel,
    defaultDiagnosticsLabel,
    hasErrors,
    type Diagnostic,
    type LintSource,
  } from './diagnostics.ts';
  import { daisyCodeTheme } from './theme.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
    /**
     * The text. Bindable.
     * @defaultValue `''`
     */
    value?: string | undefined;
    /** A language from a sub-entry, such as `json()` from `@thomasfosterau/components-code/json`. */
    language?: Extension | undefined;
    /** More CodeMirror extensions, after the built-in ones. */
    extensions?: readonly Extension[] | undefined;
    /** Where diagnostics come from, such as `jsonSyntax`. Errors make the field invalid. */
    lint?: LintSource | undefined;
    /**
     * Milliseconds after the last edit before `lint` runs.
     * @defaultValue `300`
     */
    lintDelay?: number | undefined;
    /**
     * Show line numbers.
     * @defaultValue `true`
     */
    lineNumbers?: boolean | undefined;
    /**
     * Visible lines: the editor grows from the first to the second, then scrolls.
     * @defaultValue `[6, 24]`
     */
    rows?: readonly [number, number] | undefined;
    /** Selectable and copyable, but not editable. */
    readonly?: boolean | undefined;
    /**
     * Tab indents, and Escape then Tab leaves. `false`: Tab leaves.
     * @defaultValue `true`
     */
    tabIndents?: boolean | undefined;
    /** Submits the text under this name in a form. */
    name?: string | undefined;
    /** The textbox's `id`, from `FieldControl`. */
    id?: string | undefined;
    /** The visible label's id, from `FieldControl`; names the textbox. */
    labelId?: string | undefined;
    /** Ids of the hint and error, from `FieldControl`. */
    describedBy?: string | undefined;
    /** The field shows an error, from `FieldControl`. Errors from `lint` also make it invalid. */
    invalid?: boolean | undefined;
    /** From `FieldControl`. */
    required?: boolean | undefined;
    /** The textbox's accessible name when there is no visible label. */
    label?: string | undefined;
    /**
     * The count of problems.
     * @defaultValue `` (n) => n === 0 ? 'No problems' : `${n} problems` ``
     */
    diagnosticsLabel?: ((count: number) => string) | undefined;
    /**
     * One problem in the list.
     * @defaultValue `` (diagnostic, line) => `${diagnostic.message} (line ${line})` ``
     */
    diagnosticLabel?: ((diagnostic: Diagnostic, line: number) => string) | undefined;
    /**
     * How to leave the editor, in its description, when `tabIndents`.
     * @defaultValue `'Press Escape then Tab to leave the editor.'`
     */
    tabEscapeHint?: string | undefined;
    /** The CodeMirror view, once mounted. Bindable, read-only. */
    view?: EditorView | undefined;
  }

  let {
    value = $bindable(''),
    language,
    extensions = [],
    lint,
    lintDelay = 300,
    lineNumbers = true,
    rows = [6, 24],
    readonly = false,
    tabIndents = true,
    name,
    id = `code-${Math.random().toString(36).slice(2, 10)}`,
    labelId,
    describedBy,
    invalid = false,
    required = false,
    label,
    diagnosticsLabel = defaultDiagnosticsLabel,
    diagnosticLabel = defaultDiagnosticLabel,
    tabEscapeHint = 'Press Escape then Tab to leave the editor.',
    view = $bindable(),
    class: className,
    ...rest
  }: Props = $props();

  const hintId = $derived(`${id}-tab-hint`);
  const countId = $derived(`${id}-problems`);
  let host = $state<HTMLDivElement>();
  let fallback = $state<HTMLTextAreaElement>();
  let diagnostics = $state<readonly Diagnostic[]>([]);
  const invalidNow = $derived(invalid || hasErrors(diagnostics));
  const description = $derived(
    [describedBy, lint ? countId : undefined, tabIndents ? hintId : undefined]
      .filter((part) => part !== undefined && part !== '')
      .join(' '),
  );

  const config = new Compartment();
  const attributes = new Compartment();

  const configured = (): Extension =>
    editorConfiguration({
      lineNumbers,
      tabIndents,
      language,
      lint,
      lintDelay,
      readonly,
      rows,
      extensions,
      onDiagnostics: (found) => {
        diagnostics = found;
      },
    });

  const contentAttributes = (): Extension =>
    EditorView.contentAttributes.of(
      textboxAttributes({
        id,
        labelId,
        label,
        description,
        invalid: invalidNow,
        required,
        readonly,
      }),
    );

  onMount(() => {
    if (host === undefined) return;
    // Keep what was typed into the fallback before hydration.
    if (fallback !== undefined) value = fallback.value;
    const editor = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: value,
        extensions: [
          history(),
          drawSelection(),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          autocompletion(),
          highlightActiveLine(),
          highlightSelectionMatches(),
          keymap.of([
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...historyKeymap,
            ...searchKeymap,
            ...lintKeymap,
          ]),
          daisyCodeTheme,
          config.of(configured()),
          attributes.of(contentAttributes()),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) value = update.state.doc.toString();
          }),
        ],
      }),
    });
    view = editor;
    return () => {
      editor.destroy();
      view = undefined;
    };
  });

  // CodeMirror holds its own state; these carry prop changes into it.
  $effect(() => {
    const next = configured();
    view?.dispatch({ effects: config.reconfigure(next) });
  });
  $effect(() => {
    const next = contentAttributes();
    view?.dispatch({ effects: attributes.reconfigure(next) });
  });
  $effect(() => {
    const text = value;
    if (view !== undefined && text !== view.state.doc.toString()) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
    }
  });

  const goTo = (diagnostic: Diagnostic): void => {
    if (view === undefined) return;
    view.dispatch({ selection: { anchor: diagnostic.from }, scrollIntoView: true });
    view.focus();
  };
</script>

<div {...rest} class={['code-editor flex flex-col gap-1', className]}>
  {#if view === undefined}
    <textarea
      bind:this={fallback}
      class="textarea w-full font-mono text-sm"
      {id}
      {name}
      {required}
      {readonly}
      rows={rows[0]}
      spellcheck="false"
      aria-labelledby={labelId}
      aria-label={labelId ? undefined : label}
      aria-describedby={describedBy || undefined}
      aria-invalid={invalid ? 'true' : undefined}
      >{value}</textarea>
  {:else if name !== undefined}
    <input type="hidden" {name} {value} />
  {/if}
  <div bind:this={host} class="code-editor-view" hidden={view === undefined}></div>
  {#if tabIndents}
    <p id={hintId} class="sr-only">{tabEscapeHint}</p>
  {/if}
  {#if lint}
    <DiagnosticList
      {countId}
      {diagnostics}
      text={view?.state.doc.toString() ?? value}
      {diagnosticsLabel}
      {diagnosticLabel}
      onselect={goTo}
    />
  {/if}
</div>
