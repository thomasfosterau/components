<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import FormField from '../../lib/fields/FormField.svelte';
  import Select from '../../lib/fields/Select.svelte';

  const { Story } = defineMeta({
    title: 'Fields/Select',
    component: Select,
    parameters: {
      docs: {
        description: {
          component:
            'A native `<select>`, deliberately: it is keyboard- and typeahead-complete with no script, and on a phone it opens the platform picker. `Combobox` is the rich alternative for lists too long to scroll or lists that must be fetched.',
        },
      },
    },
  });

  const ranks = [
    { value: 'family', label: 'Family' },
    { value: 'genus', label: 'Genus' },
    { value: 'species', label: 'Species' },
    { value: 'cultivar', label: 'Cultivar', disabled: true },
  ];
</script>

<Story name="With a placeholder" asChild>
  <div class="max-w-sm">
    <FormField label="Rank" hint="Cultivars are added from the taxon page.">
      {#snippet children(control)}
        <Select {...control} options={ranks} placeholder="Choose a rank" value="" />
      {/snippet}
    </FormField>
  </div>
</Story>

<Story name="Clearable placeholder" asChild>
  <!-- An optional field: the placeholder stays selectable, so a chosen value
       can be cleared back to '' on edit. -->
  <div class="max-w-sm">
    <FormField label="Rank">
      {#snippet children(control)}
        <Select {...control} options={ranks} placeholder="No rank" clearable value="genus" />
      {/snippet}
    </FormField>
  </div>
</Story>

<Story name="Bare strings" asChild>
  <div class="max-w-sm">
    <FormField label="Bed">
      {#snippet children(control)}
        <Select {...control} options={['North', 'South', 'Glasshouse']} value="South" />
      {/snippet}
    </FormField>
  </div>
</Story>

<Story name="Invalid" asChild>
  <div class="max-w-sm">
    <FormField label="Rank" errors={['Choose a rank.']}>
      {#snippet children(control)}
        <Select {...control} options={ranks} placeholder="Choose a rank" value="" />
      {/snippet}
    </FormField>
  </div>
</Story>

<Story name="Rich options" asChild>
  <!-- Rich content shows where the browser has customizable select; elsewhere each option shows its label. -->
  <div
    class="max-w-sm"
    style="--bed-north: var(--color-success); --bed-south: var(--color-warning); --bed-glass: var(--color-info)"
  >
    <FormField label="Bed">
      {#snippet children(control)}
        <Select
          {...control}
          options={[
            { value: 'north', label: 'North' },
            { value: 'south', label: 'South' },
            { value: 'glass', label: 'Glasshouse' },
          ]}
          value="south"
        >
          {#snippet option(entry)}
            <span class="flex items-center gap-2">
              <span
                class="inline-block size-3 rounded-full"
                style:background-color="var(--bed-{entry.value})"
              ></span>
              {entry.label}
            </span>
          {/snippet}
        </Select>
      {/snippet}
    </FormField>
  </div>
</Story>
