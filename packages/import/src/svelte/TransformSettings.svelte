<!--
  TransformSettings — the settings of a field filled without a column of its
  own: the constant's value, the template, or the columns one of the app's
  transforms takes. Internal to `ImportFieldMap`.
-->
<script lang="ts">
  import { FormField, Select, TextInput } from '@thomasfosterau/components';
  import type { FieldDescriptor } from '@thomasfosterau/components-import';
  import type { FieldTransform, TransformChoice } from './choices.ts';
  import type { FieldMapLabels } from './labels.ts';
  import ValueInput from './ValueInput.svelte';

  interface Props {
    field: FieldDescriptor;
    transform: FieldTransform;
    /** The app's own transform, when `transform` is one. */
    custom: TransformChoice | undefined;
    /** The table's columns, and the choice of none, as a select takes them. */
    columnOptions: readonly { readonly value: string; readonly label: string }[];
    labels: FieldMapLabels;
    onTransform: (transform: FieldTransform) => void;
  }

  let { field, transform, custom, columnOptions, labels, onTransform }: Props = $props();
</script>

{#if transform.kind === 'constant'}
  <ValueInput
    {field}
    {labels}
    label={labels.value}
    value={transform.value}
    emptyLabel={labels.chooseValue}
    onValue={(value) => onTransform({ ...transform, value })}
  />
{:else if transform.kind === 'template'}
  <FormField label={labels.templateText} hint={labels.templateHint}>
    {#snippet children(control)}
      <TextInput
        {...control}
        value={transform.template}
        oninput={(event) => onTransform({ ...transform, template: event.currentTarget.value })}
      />
    {/snippet}
  </FormField>
{:else if transform.kind === 'custom'}
  {#each custom?.columnLabels ?? [] as label, index (index)}
    <FormField {label}>
      {#snippet children(control)}
        <Select
          {...control}
          options={columnOptions}
          value={String(transform.columns[index] ?? '')}
          onchange={(event) => {
            const { value } = event.currentTarget;
            onTransform({
              ...transform,
              columns: transform.columns.with(index, value === '' ? undefined : Number(value)),
            });
          }}
        />
      {/snippet}
    </FormField>
  {/each}
{/if}
