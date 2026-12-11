<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import Autocomplete from '../../lib/fields/Autocomplete.svelte';

  const { Story } = defineMeta({
    title: 'Fields/Autocomplete',
    component: Autocomplete,
    parameters: {
      docs: {
        description: {
          component:
            'Free text with suggestions, on bits-ui’s `Combobox`. Nothing is selected: the text is the value, and picking a suggestion writes it in. `mode` follows `aria-autocomplete`: `list` filters, `none` shows the suggestions as given, `both` and `inline` preview the highlighted one in the input. `inline` draws the list in the page.',
        },
      },
    },
  });

  const plants = [
    'Rosa canina',
    'Rosa rugosa',
    'Rubus fruticosus',
    'Salvia rosmarinus',
    'Lavandula angustifolia',
    'Thymus vulgaris',
  ];
</script>

<Story name="List" asChild>
  <div class="max-w-sm">
    <Autocomplete label="Plant" suggestions={plants} placeholder="Start typing" />
  </div>
</Story>

<Story name="Inline completion (both)" asChild>
  <div class="max-w-sm">
    <Autocomplete label="Plant" suggestions={plants} mode="both" placeholder="Type “Ros”" />
  </div>
</Story>

<Story name="Unfiltered (none)" asChild>
  <div class="max-w-sm">
    <Autocomplete label="Plant" suggestions={plants.slice(0, 3)} mode="none" />
  </div>
</Story>

<Story name="In the page" asChild>
  <div class="max-w-sm">
    <Autocomplete label="Plant" suggestions={plants} inline limit={4} />
  </div>
</Story>
