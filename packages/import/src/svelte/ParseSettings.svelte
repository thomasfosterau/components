<!--
  ParseSettings — how a column's text is written, for a field that takes it
  whole: the options its kind has (numbers, dates, true and false), and the
  texts that mean an empty cell. Internal to `ImportFieldMap`.
-->
<script lang="ts">
  import { Checkbox, FormField, Select, TextInput } from '@thomasfosterau/components';
  import type { FieldDescriptor } from '@thomasfosterau/components-import';
  import type { NumberStyle, ParseChoice } from './choices.ts';
  import type { FieldMapLabels } from './labels.ts';

  interface Props {
    field: FieldDescriptor;
    parse: ParseChoice;
    labels: FieldMapLabels;
    onParse: (parse: ParseChoice) => void;
  }

  let { field, parse, labels, onParse }: Props = $props();

  type TextKey = 'empty' | 'date' | 'yes' | 'no';

  const styles: readonly NumberStyle[] = ['plain', 'comma', 'point', 'space'];
  const isNumber = $derived(field.kind === 'number' || field.kind === 'integer');
</script>

{#snippet textField(key: TextKey, hint?: string)}
  <FormField label={labels[key]} {hint}>
    {#snippet children(control)}
      <TextInput
        {...control}
        value={parse[key] ?? ''}
        oninput={(event) => onParse({ ...parse, [key]: event.currentTarget.value })}
      />
    {/snippet}
  </FormField>
{/snippet}

{#if isNumber}
  <FormField label={labels.numbers}>
    {#snippet children(control)}
      <Select
        {...control}
        options={styles.map((value) => ({ value, label: labels.numberStyles[value] }))}
        value={parse.numbers ?? 'plain'}
        onchange={(event) =>
          onParse({ ...parse, numbers: styles.find((s) => s === event.currentTarget.value) })
        }
      />
    {/snippet}
  </FormField>
  <Checkbox
    label={labels.percent}
    checked={parse.percent ?? false}
    onchange={(event) => onParse({ ...parse, percent: event.currentTarget.checked })}
  />
{:else if field.kind === 'date'}
  {@render textField('date', labels.dateHint)}
{:else if field.kind === 'boolean'}
  {@render textField('yes')}
  {@render textField('no')}
{/if}
{@render textField('empty', labels.emptyHint)}
