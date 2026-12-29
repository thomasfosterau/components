<!-- @component
The import's last step: map every row of the table, let the user fix or leave out the rows that do not fit, and hand the records to the app.
-->
<!--
  ImportSubmit — maps the whole table with the spec (the engine streams the
  rows, and the progress is announced), then says how many records are ready
  and how many rows have issues with each field. Those rows are in an editing
  `DataGrid` (`ReviewGrid`): the user fixes a source cell and its row is
  mapped again, or leaves the row out. A row stays in the grid once it is
  fixed, so the keyboard keeps its place; `showAllLabel`'s checkbox lists
  every row of the table. `edits` and `excluded` are bindable, so an app that
  remounts the step keeps them.

  What the rows still in error do to submitting is `invalidRows`: `'block'`
  disables the import button while any remain, `'exclude'` leaves them out,
  `'allow'` passes them on in `invalid`. The import button calls
  `onSubmit(result, signal)` and shows its progress and any failure; the
  signal aborts when the step goes away.

  ARIA contract: progress and the outcome go through a polite `role="status"`
  region, a failure through an `Alert`'s `role="alert"`. The grid is
  `DataGrid`'s APG grid, with each marked cell `aria-invalid` and described by
  its issue. With `onFieldSelect`, each field's count is a button.
-->
<script lang="ts" generics="S extends ServiceFreeTarget">
  import { onMount, untrack } from 'svelte';
  import { Alert, Button, Checkbox } from '@thomasfosterau/components';
  import type {
    CellEdit,
    ImportSpec,
    ImportTarget,
    SourceTable,
    Transforms,
  } from '@thomasfosterau/components-import';
  import * as Option from 'effect/Option';
  import type { HTMLAttributes } from 'svelte/elements';
  import IssueSummary from './IssueSummary.svelte';
  import {
    isColumnRead,
    issueCounts,
    reviewRows,
    withEdit,
    withOutcome,
    withoutRows,
    withRow,
    type ReviewRow,
  } from './review.ts';
  import ReviewGrid from './ReviewGrid.svelte';
  import {
    mapRow,
    mapTable,
    type ServiceFreeTarget,
    StepError,
    type ImportResult,
    type InvalidRowPolicy,
    type MappedTable,
  } from './session.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** The import target, from `importTarget(schema)`. */
    target: ImportTarget<S>;
    /** The mapping to apply. */
    spec: ImportSpec;
    /** The whole table, read as the spec says. */
    table: SourceTable;
    /** The app's own transforms, from `makeTransforms`, which the spec's `custom` mappings name. */
    transforms?: Transforms | undefined;
    /** Called with the records when the user imports them; the signal aborts if the step goes away. */
    onSubmit: (result: ImportResult<S['Type']>, signal: AbortSignal) => Promise<void>;
    /**
     * What rows that do not decode do to submitting.
     * @defaultValue `'block'`
     */
    invalidRows?: InvalidRowPolicy | undefined;
    /**
     * The user's fixes to the source cells, applied before mapping. Bindable.
     * @defaultValue `[]`
     */
    edits?: readonly CellEdit[] | undefined;
    /**
     * The source row indexes of the rows the user left out. Bindable.
     * @defaultValue `[]`
     */
    excluded?: readonly number[] | undefined;
    /** Called with a field's key from the button that counts its issues, to take the user back to its mapping. Omitted, the counts are text. */
    onFieldSelect?: ((field: string) => void) | undefined;
    /** The most rows the import takes; a larger table is refused. Omitted, there is no cap. */
    maxRows?: number | undefined;
    /**
     * How many rows with issues are marked and listed at a time.
     * @defaultValue `20`
     */
    issueLimit?: number | undefined;
    /**
     * Announced while mapping: rows done and the total.
     * @defaultValue `'Mapped 250 of 1000 rows.'`, in that shape
     */
    progressMessage?: ((done: number, total: number) => string) | undefined;
    /**
     * How many records are ready.
     * @defaultValue `'3 records are ready to import.'`, in that shape
     */
    readyMessage?: ((records: number) => string) | undefined;
    /**
     * How many rows have issues.
     * @defaultValue `'2 rows have issues.'`, in that shape
     */
    issuesMessage?: ((rows: number) => string) | undefined;
    /**
     * Under `'block'`, why the import waits.
     * @defaultValue `'Fix them or leave them out to import the rest.'`
     */
    blockedLabel?: string | undefined;
    /**
     * Under `'exclude'`, what happens to the rows with issues.
     * @defaultValue `'They will be left out.'`
     */
    excludedLabel?: string | undefined;
    /**
     * Under `'allow'`, what happens to the rows with issues.
     * @defaultValue `'They will be passed on with their issues.'`
     */
    allowedLabel?: string | undefined;
    /**
     * Said when more rows have issues than are listed: how many more.
     * @defaultValue `'And 5 more rows.'`, in that shape
     */
    moreIssuesMessage?: ((rows: number) => string) | undefined;
    /**
     * One issue's text in the list: its row's position from 1, the column's header and the message.
     * @defaultValue `'Row 4, E-mail: Expected a string.'`, in that shape
     */
    issueMessage?: ((row: number, column: string, message: string) => string) | undefined;
    /**
     * How many rows have issues with a field, by its name.
     * @defaultValue `'Email: 2 rows'`, in that shape
     */
    fieldIssuesMessage?: ((field: string, rows: number) => string) | undefined;
    /**
     * The accessible name of the list of fields with issues.
     * @defaultValue `'Fields with issues'`
     */
    fieldIssuesLabel?: string | undefined;
    /**
     * The checkbox that lists every row, not only those with issues.
     * @defaultValue `'Show every row'`
     */
    showAllLabel?: string | undefined;
    /**
     * The grid's caption, its accessible name.
     * @defaultValue `'Rows to import'`
     */
    gridLabel?: string | undefined;
    /**
     * The grid's row number column.
     * @defaultValue `'Row'`
     */
    rowLabel?: string | undefined;
    /**
     * The grid's column of whether each row is imported.
     * @defaultValue `'Import'`
     */
    includeLabel?: string | undefined;
    /**
     * A row's value in that column, imported and left out.
     * @defaultValue `{ included: 'Yes', excluded: 'No' }`
     */
    includeValues?: { readonly included: string; readonly excluded: string } | undefined;
    /**
     * The grid's column of each row's issues in words.
     * @defaultValue `'Issues'`
     */
    issuesLabel?: string | undefined;
    /**
     * A column's name when it has no header, by its position from 1.
     * @defaultValue `'Column 1'`, in that shape
     */
    columnLabel?: ((position: number) => string) | undefined;
    /**
     * The import button, by how many records it imports.
     * @defaultValue `'Import 3 records'`, in that shape
     */
    submitMessage?: ((records: number) => string) | undefined;
    /**
     * Announced once `onSubmit` resolves.
     * @defaultValue `'Imported.'`
     */
    submittedLabel?: string | undefined;
    /**
     * Shown when `onSubmit` rejects, with its message after it.
     * @defaultValue `'The import failed.'`
     */
    submitFailedLabel?: string | undefined;
    /**
     * Shown when the table is larger than `maxRows`.
     * @defaultValue `'This table has 1200 rows; an import takes at most 1000.'`, in that shape
     */
    tooManyRowsMessage?: ((rows: number, max: number) => string) | undefined;
  }

  let {
    target,
    spec,
    table,
    transforms,
    onSubmit,
    invalidRows = 'block',
    edits = $bindable([]),
    excluded = $bindable([]),
    onFieldSelect,
    maxRows,
    issueLimit = 20,
    progressMessage = (done, total) => `Mapped ${done} of ${total} rows.`,
    readyMessage = (records) =>
      records === 1 ? '1 record is ready to import.' : `${records} records are ready to import.`,
    issuesMessage = (rows) => (rows === 1 ? '1 row has issues.' : `${rows} rows have issues.`),
    blockedLabel = 'Fix them or leave them out to import the rest.',
    excludedLabel = 'They will be left out.',
    allowedLabel = 'They will be passed on with their issues.',
    moreIssuesMessage = (rows) => (rows === 1 ? 'And 1 more row.' : `And ${rows} more rows.`),
    issueMessage = (row, column, message) => `Row ${row}, ${column}: ${message}`,
    fieldIssuesMessage = (field, rows) => `${field}: ${rows} ${rows === 1 ? 'row' : 'rows'}`,
    fieldIssuesLabel = 'Fields with issues',
    showAllLabel = 'Show every row',
    gridLabel = 'Rows to import',
    rowLabel = 'Row',
    includeLabel = 'Import',
    includeValues = { included: 'Yes', excluded: 'No' },
    issuesLabel = 'Issues',
    columnLabel = (position) => `Column ${position}`,
    submitMessage = (records) => (records === 1 ? 'Import 1 record' : `Import ${records} records`),
    submittedLabel = 'Imported.',
    submitFailedLabel = 'The import failed.',
    tooManyRowsMessage = (rows, max) =>
      `This table has ${rows} rows; an import takes at most ${max}.`,
    class: className,
    ...rest
  }: Props = $props();

  let mapped = $state.raw<MappedTable<S['Type']> | undefined>(undefined);
  let done = $state(0);
  let error = $state<string | undefined>(undefined);
  let submitting = $state(false);
  let submitted = $state(false);
  let showAll = $state(false);
  /** The rows that have had issues: fixed or not, they stay in the grid. */
  let flagged = $state.raw<ReadonlySet<number>>(new Set());
  /** How many fixed rows are being mapped again. */
  let remapping = $state(0);
  /** Each row's latest fix, so an earlier one that maps slowly is dropped. */
  const turns = new Map<number, number>(); // oxlint-disable-line svelte/prefer-svelte-reactivity -- bookkeeping that nothing renders or derives from.
  let submitController: AbortController | undefined;

  const tooMany = $derived(maxRows !== undefined && table.rows.length > maxRows);

  const flag = (result: MappedTable<unknown>): void => {
    if (result.invalid.length > 0) {
      flagged = new Set([...flagged, ...result.invalid.map(({ row }) => row)]);
    }
  };

  const mapAll = async (signal: AbortSignal): Promise<void> => {
    try {
      const result = await mapTable(target, spec, table, {
        signal,
        transforms,
        edits: untrack(() => edits),
        onProgress: (count) => {
          done = count;
        },
      });
      if (signal.aborted) return;
      mapped = result;
      flag(result);
    } catch (cause) {
      if (signal.aborted) return;
      error = cause instanceof StepError ? cause.message : String(cause);
    }
  };

  $effect(() => {
    const controller = new AbortController();
    mapped = undefined;
    done = 0;
    flagged = new Set();
    submitted = false;
    error = tooMany ? tooManyRowsMessage(table.rows.length, maxRows ?? 0) : undefined;
    if (!tooMany) void mapAll(controller.signal);
    return () => controller.abort();
  });

  onMount(() => () => submitController?.abort());

  const titleOf = (key: string): string =>
    target.descriptor.fields.find((field) => field.key === key)?.title ?? key;

  /** The rows the user has not left out. */
  const kept = $derived(mapped === undefined ? undefined : withoutRows(mapped, excluded));
  const invalidCount = $derived(kept?.invalid.length ?? 0);
  const blocked = $derived(invalidRows === 'block' && invalidCount > 0);
  const unlisted = $derived(Math.max(0, invalidCount - issueLimit));
  const policyLabels = $derived({
    block: blockedLabel,
    exclude: excludedLabel,
    allow: allowedLabel,
  });
  const policyLabel = $derived(policyLabels[invalidRows]);
  const counts = $derived(kept === undefined ? [] : issueCounts(kept));
  const rows = $derived(
    mapped === undefined
      ? []
      : reviewRows(table, mapped, edits, excluded, (row) => showAll || flagged.has(row)),
  );
  const busy = $derived(mapped === undefined && error === undefined);
  /** The mapped rows while the import can still be submitted. */
  const ready = $derived(submitted ? undefined : kept);
  const status = $derived.by(() => {
    if (submitted) return submittedLabel;
    if (kept !== undefined) return readyMessage(kept.records.length);
    return error === undefined ? progressMessage(done, table.rows.length) : '';
  });

  const describe = (row: ReviewRow): string =>
    row.issues
      .map(({ field, message }) =>
        Option.match(field, {
          onNone: () => message,
          onSome: (key) => `${titleOf(key)}: ${message}`,
        }),
      )
      .join(' ');

  /** Puts `text` in a cell and maps its row again; the grid takes it back if that fails. */
  const fix = async (
    row: number,
    column: number,
    text: string,
    signal: AbortSignal,
  ): Promise<void> => {
    const isHere = (edit: CellEdit): boolean => edit.row === row && edit.column === column;
    const previous = edits.filter(isHere);
    const turn = (turns.get(row) ?? 0) + 1;
    turns.set(row, turn);
    edits = withEdit(edits, table, { row, column, text });
    remapping += 1;
    try {
      const outcome = await mapRow(target, spec, table, row, { signal, transforms, edits });
      if (turns.get(row) !== turn || mapped === undefined) return;
      mapped = withOutcome(mapped, row, outcome);
      flag(outcome);
    } catch (cause) {
      if (!signal.aborted) edits = [...edits.filter((edit) => !isHere(edit)), ...previous];
      throw cause;
    } finally {
      remapping -= 1;
    }
  };

  const submit = async (): Promise<void> => {
    if (kept === undefined || blocked) return;
    submitController?.abort();
    const controller = new AbortController();
    submitController = controller;
    submitting = true;
    error = undefined;
    const failed = invalidRows === 'exclude' ? kept.invalid.map(({ row }) => row) : [];
    const result: ImportResult<S['Type']> = {
      records: kept.records,
      excluded: [...excluded, ...failed].toSorted((a, b) => a - b),
      invalid: invalidRows === 'allow' ? kept.invalid : [],
      spec,
      edits,
    };
    try {
      await onSubmit(result, controller.signal);
      if (controller.signal.aborted) return;
      submitted = true;
    } catch (cause) {
      if (controller.signal.aborted) return;
      const detail = cause instanceof Error && cause.message !== '' ? ` ${cause.message}` : '';
      error = `${submitFailedLabel}${detail}`;
    } finally {
      if (!controller.signal.aborted) submitting = false;
    }
  };
</script>

<div {...rest} class={['flex flex-col gap-4', className]} aria-busy={busy ? 'true' : undefined}>
  <p role="status">{status}</p>

  {#if invalidCount > 0}
    <IssueSummary
      message={`${issuesMessage(invalidCount)} ${policyLabel}`}
      more={unlisted > 0 ? moreIssuesMessage(unlisted) : undefined}
      label={fieldIssuesLabel}
      fields={counts.map(({ field, rows: count }) => ({
        key: field,
        text: fieldIssuesMessage(titleOf(field), count),
      }))}
      {onFieldSelect}
    />
  {/if}

  {#if ready !== undefined && table.rows.length > 0}
    <Checkbox label={showAllLabel} bind:checked={showAll} />
  {/if}
  {#if ready !== undefined && rows.length > 0}
    <ReviewGrid
      {rows}
      {table}
      isRead={(column) => isColumnRead(spec, table, column)}
      editable={!submitting}
      {issueLimit}
      {describe}
      cellErrorLabel={issueMessage}
      onCell={fix}
      onExclude={(row, out) => {
        excluded = withRow(excluded, row, out);
      }}
      labels={{
        caption: gridLabel,
        row: rowLabel,
        include: includeLabel,
        ...includeValues,
        issues: issuesLabel,
        column: columnLabel,
      }}
    />
  {/if}

  {#if error !== undefined}
    <Alert tone="error">{error}</Alert>
  {/if}

  {#if ready !== undefined}
    <div>
      <Button
        tone="primary"
        type="button"
        disabled={blocked || submitting || remapping > 0}
        loading={submitting}
        onclick={submit}
      >
        {submitMessage(ready.records.length)}
      </Button>
    </div>
  {/if}
</div>
