<!-- @component
Two versions of a text side by side, changes highlighted, on CodeMirror's merge view: the original read-only, the changed one editable unless `readonly`.
-->
<!--
  CodeDiff — two CodeMirror textboxes, each named by its own label, so a
  screen reader knows which side it is in. Changed lines are marked with a
  gutter and background; the changes are also counted in a status line, so
  the difference doesn't rest on colour.
-->
<script lang="ts">
  import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
  import { MergeView } from '@codemirror/merge';
  import { EditorState, type Extension } from '@codemirror/state';
  import { EditorView, keymap, lineNumbers } from '@codemirror/view';
  import { onMount } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { daisyCodeTheme, editorRows } from './theme.ts';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** The earlier text, shown read-only. */
    original: string;
    /** The later text. Bindable. */
    modified?: string | undefined;
    /** A language from a sub-entry, such as `json()`. */
    language?: Extension | undefined;
    /** The changed side can't be edited either. */
    readonly?: boolean | undefined;
    /**
     * Visible lines on each side.
     * @defaultValue `[6, 24]`
     */
    rows?: readonly [number, number] | undefined;
    /**
     * Name of the original side.
     * @defaultValue `'Original'`
     */
    originalLabel?: string | undefined;
    /**
     * Name of the changed side.
     * @defaultValue `'Changed'`
     */
    modifiedLabel?: string | undefined;
    /**
     * The count of changed sections.
     * @defaultValue `` (n) => n === 0 ? 'No changes' : n === 1 ? '1 change' : `${n} changes` ``
     */
    changesLabel?: ((count: number) => string) | undefined;
  }

  let {
    original,
    modified = $bindable(original),
    language,
    readonly = false,
    rows = [6, 24],
    originalLabel = 'Original',
    modifiedLabel = 'Changed',
    changesLabel = (count: number) =>
      count === 0 ? 'No changes' : count === 1 ? '1 change' : `${count} changes`,
    class: className,
    ...rest
  }: Props = $props();

  let host = $state<HTMLDivElement>();
  let merge = $state<MergeView>();
  let changes = $state(0);

  const side = (label: string, locked: boolean): Extension => [
    lineNumbers(),
    history(),
    keymap.of([...defaultKeymap, ...historyKeymap]),
    daisyCodeTheme,
    editorRows(rows),
    language ?? [],
    EditorState.readOnly.of(locked),
    EditorView.contentAttributes.of({
      'aria-label': label,
      ...(locked ? { 'aria-readonly': 'true' } : {}),
    }),
  ];

  onMount(() => {
    if (host === undefined) return;
    const view: MergeView = new MergeView({
      parent: host,
      a: { doc: original, extensions: side(originalLabel, true) },
      b: {
        doc: modified,
        extensions: [
          side(modifiedLabel, readonly),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) modified = update.state.doc.toString();
            // The chunks are recomputed after the update, not during it.
            queueMicrotask(() => (changes = view.chunks.length));
          }),
        ],
      },
    });
    merge = view;
    changes = view.chunks.length;
    return () => view.destroy();
  });

  $effect(() => {
    const text = original;
    const a = merge?.a;
    if (a !== undefined && text !== a.state.doc.toString()) {
      a.dispatch({ changes: { from: 0, to: a.state.doc.length, insert: text } });
    }
  });
  $effect(() => {
    const text = modified;
    const b = merge?.b;
    if (b !== undefined && text !== b.state.doc.toString()) {
      b.dispatch({ changes: { from: 0, to: b.state.doc.length, insert: text } });
    }
  });
</script>

<div {...rest} class={['code-diff flex flex-col gap-1', className]}>
  <div bind:this={host}></div>
  <p role="status" class="text-base-content/70 text-sm">{changesLabel(changes)}</p>
</div>
