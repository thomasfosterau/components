<!--
  ReviewGrid — the rows of an import as an editing `DataGrid`: the source
  cells the mapping reads, to fix in place, whether each row is imported, and
  its issues in words. A fix is to the source cell, so it survives a change of
  mapping. Internal to `ImportSubmit`.

  The grid marks a cell while it still holds the text the issue was about, so
  any other text is taken and the row mapped again. Only the first `issueLimit`
  rows with issues are marked and listed above the grid; more are marked as
  those are dealt with.
-->
<script lang="ts">
  import { DataGrid, type CellChange, type TableColumn } from '@thomasfosterau/components';
  import type { SourceTable } from '@thomasfosterau/components-import';
  import { columnCount } from './choices.ts';
  import { cellIssues, type ReviewRow } from './review.ts';

  interface Props {
    rows: readonly ReviewRow[];
    table: SourceTable;
    /** Whether the mapping reads the column; the others start hidden. */
    isRead: (column: number) => boolean;
    /** Whether the cells can still be changed. */
    editable: boolean;
    issueLimit: number;
    /** One issue in words, with its field's name. */
    describe: (row: ReviewRow) => string;
    /** A cell's issue in the list above the grid. */
    cellErrorLabel: (row: number, column: string, message: string) => string;
    onCell: (row: number, column: number, text: string, signal: AbortSignal) => Promise<void>;
    onExclude: (row: number, excluded: boolean) => void;
    labels: {
      readonly caption: string;
      readonly row: string;
      readonly include: string;
      readonly included: string;
      readonly excluded: string;
      readonly issues: string;
      readonly column: (position: number) => string;
    };
  }

  let {
    rows,
    table,
    isRead,
    editable,
    issueLimit,
    describe,
    cellErrorLabel,
    onCell,
    onExclude,
    labels,
  }: Props = $props();

  const marked = $derived(
    new Set(
      rows
        .filter((row) => row.issues.length > 0 && !row.excluded)
        .slice(0, issueLimit)
        .map((row) => row.index),
    ),
  );

  const sourceColumn = (index: number): TableColumn<ReviewRow> => {
    const header = table.headers[index] ?? '';
    return {
      key: String(index),
      header: header === '' ? labels.column(index + 1) : header,
      value: (row) => row.cells[index] ?? '',
      editable: (row) => editable && !row.excluded,
      defaultHidden: !isRead(index),
      validate: (value, row) =>
        marked.has(row.index) && value === row.cells[index] ? cellIssues(row, index) : [],
    };
  };

  const columns = $derived<TableColumn<ReviewRow>[]>([
    {
      key: 'row',
      header: labels.row,
      value: (row) => row.index + 1,
      rowHeader: true,
      sortable: true,
    },
    {
      key: 'include',
      header: labels.include,
      value: (row) => (row.excluded ? labels.excluded : labels.included),
      editValue: (row) => !row.excluded,
      editor: 'checkbox',
      editable,
      hideable: false,
    },
    ...Array.from({ length: columnCount(table) }, (_, index) => sourceColumn(index)),
    { key: 'issues', header: labels.issues, value: describe },
  ]);

  const commit = async (change: CellChange<ReviewRow>, signal: AbortSignal): Promise<void> => {
    const { index } = change.row;
    if (change.column === 'include') onExclude(index, change.to !== true);
    else await onCell(index, Number(change.column), String(change.to), signal);
  };
</script>

<DataGrid
  {rows}
  {columns}
  rowKey={(row) => String(row.index)}
  editing="cell"
  onCellCommit={commit}
  virtual
  size="sm"
  viewportHeight="24rem"
  caption={labels.caption}
  columnMenu
  cellErrorLabel={({ row, column, message }) =>
    cellErrorLabel(row.index + 1, column.header, message)
  }
/>
