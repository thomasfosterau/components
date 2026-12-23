<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import { FormField } from '@thomasfosterau/components';
  import CodeEditor from '../lib/CodeEditor.svelte';
  import { css } from '../lib/languages/css.ts';
  import { json, jsonSyntax } from '../lib/languages/json.ts';
  import { markdown } from '../lib/languages/markdown.ts';
  import { sql } from '../lib/languages/sql.ts';

  const { Story } = defineMeta({
    title: 'Code/CodeEditor',
    component: CodeEditor,
    parameters: {
      docs: {
        description: {
          component:
            'A CodeMirror 6 code field. Tab indents; press Escape then Tab to leave. Diagnostics are underlined, marked in the gutter and listed under the field.',
        },
      },
    },
  });

  const spec = '{\n  "mark": "bar",\n  "encoding": {\n    "x": { "field": "bed" }\n  }\n}';
  const broken = '{\n  "mark": "bar"\n  "encoding": {}\n}';
</script>

<Story name="JSON with diagnostics" asChild>
  <FormField label="Chart spec" hint="A chart spec, as JSON.">
    {#snippet children(control)}
      <CodeEditor {...control} value={spec} language={json()} lint={jsonSyntax} />
    {/snippet}
  </FormField>
</Story>

<Story name="An error to fix" asChild>
  <FormField label="Chart spec">
    {#snippet children(control)}
      <CodeEditor {...control} value={broken} language={json()} lint={jsonSyntax} />
    {/snippet}
  </FormField>
</Story>

<Story name="Markdown, without line numbers" asChild>
  <FormField label="Notes">
    {#snippet children(control)}
      <CodeEditor
        {...control}
        value={'# Bed 3\n\nSow **broad beans** in *April*.'}
        language={markdown()}
        lineNumbers={false}
        tabIndents={false}
      />
    {/snippet}
  </FormField>
</Story>

<Story name="Read-only SQL" asChild>
  <FormField label="Saved query">
    {#snippet children(control)}
      <CodeEditor
        {...control}
        value={'SELECT bed, count(*)\nFROM plantings\nGROUP BY bed;'}
        language={sql('postgresql')}
        readonly
      />
    {/snippet}
  </FormField>
</Story>

<Story name="CSS overrides" asChild>
  <FormField label="Theme overrides">
    {#snippet children(control)}
      <CodeEditor {...control} value={':root {\n  --radius-field: 0.5rem;\n}'} language={css()} />
    {/snippet}
  </FormField>
</Story>
