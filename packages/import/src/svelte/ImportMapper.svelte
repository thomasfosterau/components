<!-- @component
A data import as a guided flow: pick a file, check how it is read, match its columns to the app's fields, and import the records the app's Schema decodes.
-->
<!--
  ImportMapper — its four steps in order: `ImportSource`
  (pick the file, detect its format, choose a table), `ImportReadOptions`
  (the header row and the rows to skip, and a `readerWith` format's reader
  options, previewed live), `ImportFieldMap`
  (say what fills each target field: a column, pre-filled from the headers,
  or a transform) and
  `ImportSubmit` (map every row, let the user fix or leave out the rows with
  issues, hand the records to `onSubmit`).

  A required field that nothing fills, or one whose settings are empty or
  can't work, blocks going on: the attempt shows each such field's error and
  moves focus to the first of them. Going back keeps
  every choice, fix and row left out, and the count of a field's issues in the
  last step goes back to that field; choosing another file or table starts the read and the map
  again. Changing the read keeps the columns the user chose and re-seeds
  the suggestions from the new headers. Changing the reader options reads
  the whole file again with them on going on, keeping the header row and
  skipped rows but starting the map again, as the columns may have moved;
  a read that fails keeps the user on the step with its reason.

  `onSubmit`'s `records` are values of the target's Schema type, so an app's
  `S` flows from `importTarget(schema)` to the records it receives. Each step
  component's own copy can be overridden through `sourceProps`,
  `readOptionsProps`, `fieldMapProps` and `submitProps`.

  ARIA contract: the steps are core `Steps`, an ordered list named by
  `label` with `aria-current="step"` on the current one. Each step's panel is
  a `region` named by its heading, and moving to another step moves focus to
  that heading (it takes `tabindex="-1"`). Progress, detection and outcomes
  are announced through each step's polite status region.
-->
<script lang="ts" generics="S extends ServiceFreeTarget">
  import { Alert, Button, Steps } from '@thomasfosterau/components';
  import {
    sourceTableFromRegion,
    type CellEdit,
    type ImportTarget,
    type SourceRead,
    type SourceTable,
    type Transforms,
  } from '@thomasfosterau/components-import';
  import { onMount, tick, type ComponentProps } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import ImportFieldMap from './ImportFieldMap.svelte';
  import ImportReadOptions from './ImportReadOptions.svelte';
  import ImportSource from './ImportSource.svelte';
  import ImportSubmit from './ImportSubmit.svelte';
  import type { FieldChoices, TransformChoice } from './choices.ts';
  import {
    canMap,
    defaultRead,
    defaultReaderChoice,
    readFile,
    sameReaderChoice,
    specFor,
    StepError,
    type ReaderChoice,
    type ServiceFreeTarget,
    type ImportFile,
    type ImportFormat,
    type ImportResult,
    type InvalidRowPolicy,
  } from './session.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** The import target, from `importTarget(schema)`: what a record is. */
    target: ImportTarget<S>;
    /** The formats the app accepts, such as `[Csv.format]` from `@thomasfosterau/effect-document/csv`. */
    formats: readonly ImportFormat[];
    /** The app's own transforms, from `makeTransforms`, which `transformChoices` name. */
    transforms?: Transforms | undefined;
    /** The transforms of `transforms` the user can fill a field with. */
    transformChoices?: readonly TransformChoice[] | undefined;
    /** Called with the records when the user imports them; the signal aborts if the mapper goes away. */
    onSubmit: (result: ImportResult<S['Type']>, signal: AbortSignal) => Promise<void>;
    /**
     * What rows that do not decode do to submitting: `'block'` needs none, `'exclude'` leaves them out, `'allow'` passes them on.
     * @defaultValue `'block'`
     */
    invalidRows?: InvalidRowPolicy | undefined;
    /** The most rows an import takes; a larger table is refused. Omitted, there is no cap. */
    maxRows?: number | undefined;
    /**
     * The most records the read options step's preview read takes, for a format with a `readerWith`.
     * @defaultValue `200`
     */
    previewRows?: number | undefined;
    /**
     * The heading level of each step's title.
     * @defaultValue `2`
     */
    headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
    /**
     * The step list's accessible name.
     * @defaultValue `'Import progress'`
     */
    label?: string | undefined;
    /**
     * The first step's name.
     * @defaultValue `'Choose a file'`
     */
    sourceLabel?: string | undefined;
    /**
     * The second step's name.
     * @defaultValue `'Check the table'`
     */
    readOptionsLabel?: string | undefined;
    /**
     * The third step's name.
     * @defaultValue `'Match the columns'`
     */
    fieldMapLabel?: string | undefined;
    /**
     * The last step's name.
     * @defaultValue `'Import'`
     */
    submitLabel?: string | undefined;
    /**
     * The button back to the previous step.
     * @defaultValue `'Back'`
     */
    backLabel?: string | undefined;
    /**
     * The button on to the next step.
     * @defaultValue `'Continue'`
     */
    continueLabel?: string | undefined;
    /**
     * Shown when reading the whole file with the chosen reader options fails, with its reason after it.
     * @defaultValue `'The file could not be read with these options.'`
     */
    readFailedMessage?: string | undefined;
    /**
     * Shown when the chosen reader options leave the file without its table.
     * @defaultValue `'With these options, the file has no table to import.'`
     */
    noTableMessage?: string | undefined;
    /** Copy and options for the source step; `formats` and `source` are the mapper's. */
    sourceProps?: Omit<ComponentProps<typeof ImportSource>, 'formats' | 'source'> | undefined;
    /** Copy and options for the read options step; the table, file and how they are read are the mapper's. */
    readOptionsProps?:
      | Omit<
          ComponentProps<typeof ImportReadOptions>,
          'table' | 'read' | 'source' | 'reader' | 'previewRows'
        >
      | undefined;
    /** Copy and options for the field map; the target, table, read, choices and transforms are the mapper's. */
    fieldMapProps?:
      | Omit<
          ComponentProps<typeof ImportFieldMap<S>>,
          'target' | 'table' | 'read' | 'choices' | 'showErrors' | 'transforms' | 'transformChoices'
        >
      | undefined;
    /** Copy and options for the last step; the target, spec, table, transforms, policy, cap, fixes and callbacks are the mapper's. */
    submitProps?:
      | Omit<
          ComponentProps<typeof ImportSubmit<S>>,
          | 'target'
          | 'spec'
          | 'table'
          | 'transforms'
          | 'onSubmit'
          | 'invalidRows'
          | 'maxRows'
          | 'edits'
          | 'excluded'
          | 'onFieldSelect'
        >
      | undefined;
  }

  let {
    target,
    formats,
    transforms,
    transformChoices,
    onSubmit,
    invalidRows = 'block',
    maxRows,
    previewRows = 200,
    headingLevel = 2,
    label = 'Import progress',
    sourceLabel = 'Choose a file',
    readOptionsLabel = 'Check the table',
    fieldMapLabel = 'Match the columns',
    submitLabel = 'Import',
    backLabel = 'Back',
    continueLabel = 'Continue',
    readFailedMessage = 'The file could not be read with these options.',
    noTableMessage = 'With these options, the file has no table to import.',
    sourceProps,
    readOptionsProps,
    fieldMapProps,
    submitProps,
    class: className,
    ...rest
  }: Props = $props();

  const uid = $props.id();

  let step = $state(0);
  let source = $state.raw<ImportFile | undefined>(undefined);
  let read = $state.raw<SourceRead>({ skipRows: 0 });
  let reader = $state.raw<ReaderChoice>(defaultReaderChoice);
  let readError = $state<string | undefined>(undefined);
  let busy = $state(false);
  let controller: AbortController | undefined;
  let choices = $state.raw<FieldChoices>({});
  let edits = $state.raw<readonly CellEdit[]>([]);
  let excluded = $state.raw<readonly number[]>([]);
  let showErrors = $state(false);
  let heading = $state<HTMLElement | undefined>(undefined);
  let panel = $state<HTMLElement | undefined>(undefined);

  const steps = $derived([
    { id: 'source', label: sourceLabel },
    { id: 'read', label: readOptionsLabel },
    { id: 'fields', label: fieldMapLabel },
    { id: 'submit', label: submitLabel },
  ]);
  const titles = $derived([sourceLabel, readOptionsLabel, fieldMapLabel, submitLabel]);
  const last = 3;

  /** Drops what the user said about the old table's columns and rows. */
  const startMapAgain = (): void => {
    choices = {};
    edits = [];
    excluded = [];
    showErrors = false;
  };

  // A new file or table starts the map again, from the table's own header guess.
  let mappedTable: unknown = undefined;
  $effect.pre(() => {
    const table = source?.table;
    if (table === mappedTable) return;
    mappedTable = table;
    read = table === undefined ? { skipRows: 0 } : defaultRead(table);
    reader = source?.reader ?? defaultReaderChoice;
    readError = undefined;
    startMapAgain();
  });

  onMount(() => () => controller?.abort());

  /**
   * Reads the whole file again with the chosen reader options, keeping the
   * read but not the choices, as the columns may have moved. Whether the
   * step can go on.
   */
  const reread = async (file: ImportFile, choice: ReaderChoice): Promise<boolean> => {
    controller?.abort();
    controller = new AbortController();
    const signal = controller.signal;
    busy = true;
    readError = undefined;
    try {
      const { tables, encoding } = await readFile(file.file, file.format, { reader: choice, signal });
      if (signal.aborted) return false;
      const next = tables[file.tables.indexOf(file.table)] ?? tables[0];
      if (next === undefined) {
        readError = noTableMessage;
        return false;
      }
      // Marked as seen first, so the new table keeps the user's read.
      mappedTable = next;
      source = { ...file, tables, table: next, reader: choice, encoding };
      startMapAgain();
      return true;
    } catch (cause) {
      if (signal.aborted) return false;
      const detail = cause instanceof StepError ? ` ${cause.message}` : '';
      readError = `${readFailedMessage}${detail}`;
      return false;
    } finally {
      if (!signal.aborted) busy = false;
    }
  };

  const table = $derived(source === undefined ? undefined : sourceTableFromRegion(source.table, read));
  const spec = $derived(
    source === undefined || table === undefined ? undefined : specFor(source, read, table, choices),
  );

  const goTo = async (next: number): Promise<void> => {
    step = next;
    await tick();
    heading?.focus();
  };

  /** Back to the field map, at the field with this key. */
  const reviseField = async (key: string): Promise<void> => {
    await goTo(2);
    panel
      ?.querySelector<HTMLElement>(`[data-import-field="${CSS.escape(key)}"] select`)
      ?.focus();
  };

  /** Whether the field map can be applied to `rows`. */
  const checked = async (rows: SourceTable): Promise<boolean> => {
    controller?.abort();
    controller = new AbortController();
    return canMap(target, choices, rows, { transforms, signal: controller.signal });
  };

  const advance = async (): Promise<void> => {
    if (step < 2) {
      if (source === undefined) return;
      const changed =
        step === 1 &&
        source.format.readerWith !== undefined &&
        !sameReaderChoice(reader, source.reader);
      if (changed && !(await reread(source, reader))) return;
      await goTo(step + 1);
      return;
    }
    if (table === undefined || !(await checked(table))) {
      showErrors = true;
      await tick();
      panel?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    await goTo(last);
  };
</script>

<div {...rest} class={['flex flex-col gap-6', className]}>
  <Steps items={steps} current={step} {label} />

  <section class="flex flex-col gap-4" aria-labelledby={`${uid}-heading`} bind:this={panel}>
    <svelte:element
      this={`h${headingLevel}`}
      id={`${uid}-heading`}
      tabindex="-1"
      class="text-lg font-semibold focus:outline-none"
      bind:this={heading}
    >
      {titles[step]}
    </svelte:element>

    {#if step === 0}
      <ImportSource {...sourceProps} {formats} bind:source />
    {:else if step === 1 && source !== undefined}
      <ImportReadOptions
        {...readOptionsProps}
        table={source.table}
        {source}
        {previewRows}
        bind:read
        bind:reader
      />
      {#if readError !== undefined}
        <Alert tone="error" live="assertive">{readError}</Alert>
      {/if}
    {:else if step === 2 && source !== undefined}
      <ImportFieldMap
        {...fieldMapProps}
        {target}
        table={source.table}
        {read}
        {transforms}
        {transformChoices}
        {showErrors}
        bind:choices
      />
    {:else if step === last && spec !== undefined && table !== undefined}
      <ImportSubmit
        {...submitProps}
        {target}
        {spec}
        {table}
        {transforms}
        {onSubmit}
        {invalidRows}
        {maxRows}
        bind:edits
        bind:excluded
        onFieldSelect={reviseField}
      />
    {/if}
  </section>

  <div class="flex gap-2">
    {#if step > 0}
      <Button type="button" variant="ghost" onclick={() => goTo(step - 1)}>{backLabel}</Button>
    {/if}
    {#if step < last}
      <Button
        type="button"
        tone="primary"
        disabled={(step === 0 && source === undefined) || busy}
        onclick={advance}
      >
        {continueLabel}
      </Button>
    {/if}
  </div>
</div>
