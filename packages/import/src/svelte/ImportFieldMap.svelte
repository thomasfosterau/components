<!-- @component
The import's field map: one row per target field, each choosing the source column it reads or another way to fill it, pre-filled from the column headers.
-->
<!--
  ImportFieldMap — one `FormField` per target field: its title, description
  and required flag, a `Select` of what fills it, and a sample of what that
  gives on the first rows. A field takes a column (whole, one part of it, what
  a pattern finds, or another value for each value), the same value on every
  row, several columns joined, or one of the app's own transforms
  (`transformChoices`, run by `transforms`). A column's options say how its
  numbers, dates, true and false, and empty cells are written.

  The choices are pre-filled from `suggestMapping` and marked as suggestions
  until the user changes them. A column may feed more than one field, and the
  columns no field reads are listed, so it is visible what the import drops.
  The table is read as `read` says, which `ImportReadOptions` sets.

  `choices` is bindable; `specFor` turns them into a spec. A required field
  that nothing fills, or a setting left empty, is an error only once
  `showErrors` is set (the mapper sets it when the user tries to go on), so
  the step does not open on a wall of errors. Settings that can't work, such
  as a malformed pattern, are an error at once.

  ARIA contract: each field's label, hint (description, suggestion and
  sample) and errors stay tied together through `FormField`, and its picker is
  a native `Select`. A column's options are a `Disclosure` named after the
  field; the other ways' settings are a `group` named after it. The list of
  unused columns is plain text in a polite `role="status"` region, so a change
  is announced.
-->
<script lang="ts" generics="S extends ServiceFreeTarget">
  import {
    sourceTableFromRegion,
    suggestMapping,
    type ImportTarget,
    type SourceRead,
    type Transforms,
  } from '@thomasfosterau/components-import';
  import type { TableRegion } from '@thomasfosterau/effect-document/schema';
  import { untrack } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import {
    columnCount,
    seedChoices,
    unusedColumns,
    type FieldChoices,
    type TransformChoice,
  } from './choices.ts';
  import ImportFieldRow from './ImportFieldRow.svelte';
  import { defaultFieldMapLabels, type FieldMapLabels } from './labels.ts';
  import type { ServiceFreeTarget } from './session.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** The import target, from `importTarget(schema)`. */
    target: ImportTarget<S>;
    /** The table to map: the source step's chosen table. */
    table: TableRegion;
    /** Where the header is and how many rows are skipped, as the read options step set them. */
    read: SourceRead;
    /** What fills each target field, keyed by field. Bindable; seeded from the suggestions. */
    choices?: FieldChoices | undefined;
    /** The app's own transforms, from `makeTransforms`, which `transformChoices` name. */
    transforms?: Transforms | undefined;
    /**
     * The transforms of `transforms` the user can fill a field with.
     * @defaultValue `[]`
     */
    transformChoices?: readonly TransformChoice[] | undefined;
    /**
     * Show the error on each field that is not filled in: a required one with nothing, or a setting left empty.
     * @defaultValue `false`
     */
    showErrors?: boolean | undefined;
    /**
     * How many of the first rows the sample shows values from.
     * @defaultValue `3`
     */
    sampleSize?: number | undefined;
    /**
     * How many of a column's different values are listed when each becomes another value.
     * @defaultValue `50`
     */
    valueLimit?: number | undefined;
    /**
     * The picker's choice for nothing.
     * @defaultValue `'Don’t import'`
     */
    notMappedLabel?: string | undefined;
    /**
     * A column's name when it has no header, by its position from 1.
     * @defaultValue `'Column 1'`, in that shape
     */
    columnLabel?: ((position: number) => string) | undefined;
    /**
     * Read in a field's hint while its column is a suggestion.
     * @defaultValue `'Suggested from the column headers.'`
     */
    suggestedLabel?: string | undefined;
    /**
     * The sample, from the values given.
     * @defaultValue `'Sample: Ada, Lin.'`, in that shape
     */
    sampleMessage?: ((values: readonly string[]) => string) | undefined;
    /**
     * Read when the field gets no value from the sampled rows.
     * @defaultValue `'No values in the first rows.'`
     */
    emptySampleLabel?: string | undefined;
    /**
     * Read when a sampled row does not fit the field, from the reason.
     * @defaultValue `'Not every row fits: Expected a number.'`, in that shape
     */
    sampleIssueMessage?: ((reason: string) => string) | undefined;
    /**
     * The error on a required field with no column.
     * @defaultValue `'Choose a column for this required field.'`
     */
    requiredMessage?: string | undefined;
    /**
     * The error on a field with a setting left empty.
     * @defaultValue `'Fill in the settings for this field.'`
     */
    incompleteMessage?: string | undefined;
    /**
     * The error on a field whose settings can't work, from the reason.
     * @defaultValue the reason
     */
    invalidMessage?: ((reason: string) => string) | undefined;
    /**
     * The list of the columns no field reads.
     * @defaultValue `'Not imported: Notes, Phone.'`, in that shape
     */
    unusedMessage?: ((columns: readonly string[]) => string) | undefined;
    /**
     * Read when every column is imported.
     * @defaultValue `'Every column is imported.'`
     */
    allUsedLabel?: string | undefined;
    /**
     * The words for the ways to fill a field and their settings; the ones left out stay in English.
     * @defaultValue `{}`
     */
    labels?: Partial<FieldMapLabels> | undefined;
  }

  let {
    target,
    table,
    read,
    choices = $bindable({}),
    transforms,
    transformChoices = [],
    showErrors = false,
    sampleSize = 3,
    valueLimit = 50,
    notMappedLabel = 'Don’t import',
    columnLabel = (position) => `Column ${position}`,
    suggestedLabel = 'Suggested from the column headers.',
    sampleMessage = (values) => `Sample: ${values.join(', ')}.`,
    emptySampleLabel = 'No values in the first rows.',
    sampleIssueMessage = (reason) => `Not every row fits: ${reason}`,
    requiredMessage = 'Choose a column for this required field.',
    incompleteMessage = 'Fill in the settings for this field.',
    invalidMessage = (reason) => reason,
    unusedMessage = (columns) => `Not imported: ${columns.join(', ')}.`,
    allUsedLabel = 'Every column is imported.',
    labels = {},
    class: className,
    ...rest
  }: Props = $props();

  const source = $derived(sourceTableFromRegion(table, read));
  const columnNames = $derived(
    Array.from({ length: columnCount(source) }, (_, index) => {
      const header = source.headers[index] ?? '';
      return header === '' ? columnLabel(index + 1) : header;
    }),
  );

  // Re-seed whenever the table or its read changes: a suggestion follows the
  // headers, a column the user chose stays.
  $effect(() => {
    const suggestions = suggestMapping(target, source);
    choices = seedChoices(
      target,
      suggestions,
      untrack(() => choices),
    );
  });

  const messages = $derived({
    notMapped: notMappedLabel,
    suggested: suggestedLabel,
    sample: sampleMessage,
    emptySample: emptySampleLabel,
    sampleIssue: sampleIssueMessage,
    required: requiredMessage,
    incomplete: incompleteMessage,
    invalid: invalidMessage,
  });
  const words = $derived({ ...defaultFieldMapLabels, ...labels });
  const nothing = { column: undefined, suggested: false };
  const unused = $derived(unusedColumns(source, choices).map((index) => columnNames[index] ?? ''));
</script>

<div {...rest} class={['flex flex-col gap-4', className]}>
  {#each target.descriptor.fields as field (field.key)}
    <ImportFieldRow
      {target}
      {field}
      table={source}
      choice={choices[field.key] ?? nothing}
      onChoice={(choice) => {
        choices = { ...choices, [field.key]: choice };
      }}
      {columnNames}
      {transforms}
      {transformChoices}
      {showErrors}
      {sampleSize}
      {valueLimit}
      {messages}
      labels={words}
    />
  {/each}

  <p role="status" class="text-base-content/70 text-sm">
    {unused.length === 0 ? allUsedLabel : unusedMessage(unused)}
  </p>
</div>
