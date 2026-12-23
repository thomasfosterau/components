<!--
  ImportFieldRow — one target field of the map: the picker of what fills it
  (a column, or another way), a sample of what that gives, and its settings.
  A column's settings wait in a disclosure, as most columns need none; the
  other ways' are in the open. Every problem with the choice is an error on
  the picker, so there is one place to look for it and to send focus.
  Internal to `ImportFieldMap`.
-->
<script lang="ts" generics="S extends ServiceFreeTarget">
  import { Disclosure, FormField, Select } from '@thomasfosterau/components';
  import type {
    FieldDescriptor,
    ImportTarget,
    SourceTable,
    Transforms,
  } from '@thomasfosterau/components-import';
  import {
    choiceGap,
    mappingOf,
    unknownColumn,
    type FieldChoice,
    type FieldTransform,
    type TransformChoice,
  } from './choices.ts';
  import ColumnSettings from './ColumnSettings.svelte';
  import type { FieldMapLabels } from './labels.ts';
  import { sampleField, type FieldSample, type ServiceFreeTarget } from './session.ts';
  import TransformSettings from './TransformSettings.svelte';

  interface Props {
    target: ImportTarget<S>;
    field: FieldDescriptor;
    table: SourceTable;
    choice: FieldChoice;
    onChoice: (choice: FieldChoice) => void;
    /** Each column's name, by position. */
    columnNames: readonly string[];
    transforms: Transforms | undefined;
    transformChoices: readonly TransformChoice[];
    showErrors: boolean;
    sampleSize: number;
    valueLimit: number;
    /** The words that are props of `ImportFieldMap` itself. */
    messages: {
      readonly notMapped: string;
      readonly suggested: string;
      readonly sample: (values: readonly string[]) => string;
      readonly emptySample: string;
      readonly sampleIssue: (message: string) => string;
      readonly required: string;
      readonly incomplete: string;
      readonly invalid: (reason: string) => string;
    };
    labels: FieldMapLabels;
  }

  let {
    target,
    field,
    table,
    choice,
    onChoice,
    columnNames,
    transforms,
    transformChoices,
    showErrors,
    sampleSize,
    valueLimit,
    messages,
    labels,
  }: Props = $props();

  const name = $derived(field.title ?? field.key);
  const transform = $derived(choice.transform);
  const customs = $derived(
    transformChoices.filter((custom) => custom.fields?.includes(field.key) ?? true),
  );
  const custom = $derived(
    transform?.kind === 'custom' ? customs.find((c) => c.name === transform.name) : undefined,
  );

  const noColumn = $derived({ value: '', label: messages.notMapped });
  const columnOptions = $derived(
    columnNames.map((label, index) => ({ value: String(index), label })),
  );
  const options = $derived([
    noColumn,
    ...columnOptions.map(({ value, label }) => ({ value, label, group: labels.columns })),
    { value: 'constant', label: labels.constant, group: labels.otherWays },
    { value: 'template', label: labels.template, group: labels.otherWays },
    ...(transform?.kind === 'saved'
      ? [{ value: 'saved', label: labels.saved, group: labels.otherWays }]
      : []),
    ...customs.map((c) => ({
      value: `custom:${c.name}`,
      label: c.label,
      group: labels.otherWays,
    })),
  ]);

  const picked = $derived.by(() => {
    if (transform?.kind === 'custom') return `custom:${transform.name}`;
    return choice.column === undefined ? (transform?.kind ?? '') : String(choice.column);
  });

  const startOf = (value: string): FieldTransform | undefined => {
    if (value === 'constant') return { kind: 'constant', value: '' };
    if (value === 'template') return { kind: 'template', template: '' };
    const found = customs.find((c) => value === `custom:${c.name}`);
    return found === undefined
      ? undefined
      : {
          kind: 'custom',
          name: found.name,
          columns: found.columnLabels.map(() => undefined),
          args: found.args,
        };
  };

  const pick = (value: string): void => {
    const start = startOf(value);
    onChoice({
      column: start !== undefined || value === '' ? undefined : Number(value),
      suggested: false,
      transform: start,
    });
  };

  const gap = $derived(choiceGap(field, choice));
  const unknown = $derived(
    transform?.kind === 'template' ? unknownColumn(table, transform.template) : undefined,
  );
  const mapping = $derived(mappingOf(table, choice));

  /** What the mapping gives the first rows, or why it cannot be applied. */
  let sample = $state.raw<FieldSample | { readonly invalid: string } | undefined>(undefined);

  $effect(() => {
    if (gap !== undefined || mapping.kind === 'skip') {
      sample = undefined;
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    // A constant gives every row the same value, so one row shows it.
    const rows = mapping.kind === 'constant' ? 1 : sampleSize;
    const load = async (): Promise<void> => {
      try {
        const next = await sampleField(target, field, mapping, table, { signal, transforms, rows });
        if (!signal.aborted) sample = next;
      } catch (cause) {
        if (signal.aborted) return;
        sample = { invalid: cause instanceof Error ? cause.message : String(cause) };
      }
    };
    void load();
    return () => controller.abort();
  });

  const sampleHints = $derived.by((): readonly string[] => {
    if (sample === undefined || 'invalid' in sample) return [];
    const { values, issue } = sample;
    if (values.length === 0 && issue === undefined) return [messages.emptySample];
    return [
      ...(values.length === 0 ? [] : [messages.sample(values)]),
      ...(issue === undefined ? [] : [messages.sampleIssue(issue)]),
    ];
  });
  const hint = $derived(
    [field.description, choice.suggested ? messages.suggested : undefined, ...sampleHints]
      .filter((part) => part !== undefined)
      .join(' '),
  );

  const errors = $derived.by((): string[] => {
    if (gap !== undefined) {
      return showErrors ? [gap === 'missing' ? messages.required : messages.incomplete] : [];
    }
    if (unknown !== undefined) return [labels.unknownColumn(unknown)];
    return sample !== undefined && 'invalid' in sample ? [messages.invalid(sample.invalid)] : [];
  });
</script>

<div class="flex flex-col gap-2" data-import-field={field.key}>
  <FormField
    label={name}
    required={field.isRequired}
    hint={hint === '' ? undefined : hint}
    {errors}
  >
    {#snippet children(control)}
      <Select
        {...control}
        {options}
        value={picked}
        onchange={(event) => pick(event.currentTarget.value)}
      />
    {/snippet}
  </FormField>

  {#if choice.column !== undefined}
    <Disclosure title={labels.options(name)} contentClass="flex flex-col gap-4">
      <ColumnSettings
        {field}
        {choice}
        column={choice.column}
        {table}
        {valueLimit}
        {labels}
        {onChoice}
      />
    </Disclosure>
  {:else if transform !== undefined && transform.kind !== 'saved'}
    <div
      role="group"
      aria-label={labels.settings(name)}
      class="border-base-300 flex flex-col gap-4 border-s-2 ps-4"
    >
      <TransformSettings
        {field}
        {transform}
        {custom}
        columnOptions={[noColumn, ...columnOptions]}
        {labels}
        onTransform={(next) => onChoice({ ...choice, transform: next })}
      />
    </div>
  {/if}
</div>
