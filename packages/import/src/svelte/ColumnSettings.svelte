<!--
  ColumnSettings — what a field takes from its column: the whole value, one
  part of it, what a pattern finds, or another value for each value, with
  that choice's settings. Internal to `ImportFieldMap`.
-->
<script lang="ts">
  import { FormField, NumberField, Select, TextInput } from '@thomasfosterau/components';
  import type { FieldDescriptor, SourceTable } from '@thomasfosterau/components-import';
  import {
    columnValues,
    seedValueMap,
    type FieldChoice,
    type FieldTransform,
  } from './choices.ts';
  import type { FieldMapLabels } from './labels.ts';
  import ParseSettings from './ParseSettings.svelte';
  import ValueInput from './ValueInput.svelte';

  interface Props {
    field: FieldDescriptor;
    choice: FieldChoice;
    /** The choice's column. */
    column: number;
    table: SourceTable;
    /** How many of the column's values are listed to map. */
    valueLimit: number;
    labels: FieldMapLabels;
    onChoice: (choice: FieldChoice) => void;
  }

  let { field, choice, column, table, valueLimit, labels, onChoice }: Props = $props();

  type Take = keyof FieldMapLabels['takes'];
  type ValueMap = Extract<FieldTransform, { kind: 'valueMap' }>;

  const takes: readonly Take[] = ['whole', 'split', 'regex', 'valueMap'];
  const otherwises: readonly ValueMap['otherwise'][] = ['keep', 'undefined', 'error'];

  const transform = $derived(choice.transform);
  const listed = $derived(
    transform?.kind === 'valueMap' ? columnValues(table, column, valueLimit) : undefined,
  );

  /** What each thing to take starts as. */
  const starts: Record<Take, () => FieldTransform | undefined> = {
    whole: () => undefined,
    split: () => ({ kind: 'split', separator: ' ', index: 0 }),
    regex: () => ({ kind: 'regex', pattern: '', group: 0 }),
    valueMap: () => ({
      kind: 'valueMap',
      map: seedValueMap(field, columnValues(table, column, valueLimit).values),
      otherwise: 'keep',
    }),
  };

  const change = (next: FieldTransform | undefined): void =>
    onChoice({ ...choice, suggested: false, transform: next });
  const take = (value: string): void => {
    const found = takes.find((t) => t === value);
    if (found !== undefined) change(starts[found]());
  };
</script>

{#snippet textField(label: string, value: string, onText: (text: string) => void)}
  <FormField {label}>
    {#snippet children(control)}
      <TextInput {...control} {value} oninput={(event) => onText(event.currentTarget.value)} />
    {/snippet}
  </FormField>
{/snippet}

{#snippet countField(
  label: string,
  hint: string | undefined,
  min: number,
  value: number,
  onCount: (count: number) => void,
)}
  <FormField {label} {hint}>
    {#snippet children(control)}
      <NumberField
        {...control}
        {value}
        {min}
        step={1}
        formatOptions={{ maximumFractionDigits: 0 }}
        onCommit={(count) => onCount(count ?? min)}
      />
    {/snippet}
  </FormField>
{/snippet}

{#snippet valueMap(map: ValueMap)}
  {#each listed?.values ?? [] as value (value)}
    <ValueInput
      {field}
      {labels}
      label={labels.becomes(value)}
      value={map.map[value] ?? ''}
      emptyLabel={labels.notMapped}
      onValue={(to) => change({ ...map, map: { ...map.map, [value]: to } })}
    />
  {/each}
  {#if listed !== undefined && listed.more > 0}
    <p class="text-sm">{labels.moreValues(listed.more)}</p>
  {/if}
  <FormField label={labels.otherwise}>
    {#snippet children(control)}
      <Select
        {...control}
        options={otherwises.map((value) => ({ value, label: labels.otherwises[value] }))}
        value={map.otherwise}
        onchange={(event) => {
          const otherwise = otherwises.find((o) => o === event.currentTarget.value);
          if (otherwise !== undefined) change({ ...map, otherwise });
        }}
      />
    {/snippet}
  </FormField>
{/snippet}

<FormField label={labels.take}>
  {#snippet children(control)}
    <Select
      {...control}
      options={takes.map((value) => ({ value, label: labels.takes[value] }))}
      value={transform?.kind ?? 'whole'}
      onchange={(event) => take(event.currentTarget.value)}
    />
  {/snippet}
</FormField>

{#if transform === undefined}
  <ParseSettings
    {field}
    {labels}
    parse={choice.parse ?? {}}
    onParse={(parse) => onChoice({ ...choice, suggested: false, parse })}
  />
{:else if transform.kind === 'split'}
  {@render textField(labels.separator, transform.separator, (separator) =>
    change({ ...transform, separator }),
  )}
  {@render countField(labels.part, undefined, 1, transform.index + 1, (part) =>
    change({ ...transform, index: part - 1 }),
  )}
{:else if transform.kind === 'regex'}
  {@render textField(labels.pattern, transform.pattern, (pattern) =>
    change({ ...transform, pattern }),
  )}
  {@render countField(labels.group, labels.groupHint, 0, transform.group, (group) =>
    change({ ...transform, group }),
  )}
{:else if transform.kind === 'valueMap'}
  {@render valueMap(transform)}
{/if}
