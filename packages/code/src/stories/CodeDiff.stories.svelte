<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import CodeDiff from '../lib/CodeDiff.svelte';
  import { json } from '../lib/languages/json.ts';

  const { Story } = defineMeta({
    title: 'Code/CodeDiff',
    component: CodeDiff,
    parameters: {
      docs: {
        description: {
          component:
            'Two versions side by side: the original read-only, the changed one editable. Changes are counted in a status line.',
        },
      },
    },
  });

  const before = '{\n  "mark": "bar",\n  "title": "Yield"\n}';
  const after = '{\n  "mark": "line",\n  "title": "Yield by week"\n}';
</script>

<Story name="Two versions of a spec" asChild>
  <CodeDiff original={before} modified={after} language={json()} />
</Story>

<Story name="Read-only" asChild>
  <CodeDiff original={before} modified={after} language={json()} readonly />
</Story>
