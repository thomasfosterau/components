<script lang="ts">
  import { FormField } from '@thomasfosterau/components';
  import { EditorView } from '@codemirror/view';
  import CodeEditor from '../../src/lib/CodeEditor.svelte';
  import { json, jsonSyntax } from '../../src/lib/languages/json.ts';

  interface Props {
    value?: string;
    readonly?: boolean;
    tabIndents?: boolean;
    lint?: boolean;
  }

  let {
    value = $bindable('{\n  "a": 1\n}'),
    readonly = false,
    tabIndents = true,
    lint = true,
  }: Props = $props();
  let cursorLine = $state(0);
  const trackCursor = EditorView.updateListener.of((update) => {
    cursorLine = update.state.doc.lineAt(update.state.selection.main.head).number;
  });
</script>

<form data-testid="form" onsubmit={(event) => event.preventDefault()}>
  <FormField label="Chart spec">
    {#snippet children(control)}
      <CodeEditor
        {...control}
        bind:value
        extensions={[trackCursor]}
        name="spec"
        language={json()}
        lint={lint ? jsonSyntax : undefined}
        lintDelay={50}
        {readonly}
        {tabIndents}
      />
    {/snippet}
  </FormField>
  <button type="submit">Save</button>
</form>
<span data-testid="value">{JSON.stringify(value).replaceAll(' ', '·')}</span>
<span data-testid="cursor-line">{cursorLine}</span>
