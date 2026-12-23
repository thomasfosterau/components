<!--
  ValueInput — one value of a target field, as text: a select of the values a
  literal or boolean field takes, a text input for any other. Internal to
  `ImportFieldMap`.
-->
<script lang="ts">
  import { FormField, Select, TextInput } from '@thomasfosterau/components';
  import type { FieldDescriptor } from '@thomasfosterau/components-import';
  import type { FieldMapLabels } from './labels.ts';

  interface Props {
    field: FieldDescriptor;
    label: string;
    value: string;
    /** The select's choice of no value. */
    emptyLabel: string;
    labels: FieldMapLabels;
    onValue: (value: string) => void;
  }

  let { field, label, value, emptyLabel, labels, onValue }: Props = $props();

  const values = $derived(
    field.kind === 'boolean'
      ? [
          { value: 'true', label: labels.booleans.true },
          { value: 'false', label: labels.booleans.false },
        ]
      : field.enum?.map((member) => ({ value: String(member), label: String(member) })),
  );
</script>

<FormField {label}>
  {#snippet children(control)}
    {#if values === undefined}
      <TextInput {...control} {value} oninput={(event) => onValue(event.currentTarget.value)} />
    {:else}
      <Select
        {...control}
        options={[{ value: '', label: emptyLabel }, ...values]}
        {value}
        onchange={(event) => onValue(event.currentTarget.value)}
      />
    {/if}
  {/snippet}
</FormField>
