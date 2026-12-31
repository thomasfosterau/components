<!--
  @component
  A spreadsheet: lettered columns and numbered rows of values and formulas,
  with a name box, a formula bar, range selection, clipboard, fill, undo and
  frozen panes. An APG grid; the keys follow spreadsheet conventions and are
  listed in the package README.
-->
<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import type { HTMLAttributes } from 'svelte/elements';
  import { describe, displayValue, formatters, isNumeric } from './display.ts';
  import { editorAction, gridAction } from './keys.ts';
  import { defaultLabels, type SheetLabels } from './labels.ts';
  import { offsetsOf, reveal, visibleSpan } from './layout.ts';
  import type { CellChange, SheetModel } from './model.ts';
  import { columnName, formatAddress, formatRange, parseRange, type Address } from './reference.ts';
  import { SheetView } from './sheet-view.svelte.ts';
  import { isError } from './value.ts';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'onchange'> {
    /** The cells, from `createSheet()` or `fromCSV()`. */
    sheet: SheetModel;
    /** The grid's accessible name. */
    label: string;
    /**
     * Rows and columns that stay in view as the rest scrolls.
     * @defaultValue `{ rows: 1, columns: 0 }`
     */
    frozen?: { rows: number; columns: number } | undefined;
    /** @defaultValue `true` */
    formulaBar?: boolean | undefined;
    /** @defaultValue `false` */
    readonly?: boolean | undefined;
    /** Called after each edit, paste, fill, clear, undo or redo, with the entries before and after. */
    onChange?: ((changes: readonly CellChange[]) => void) | undefined;
    /** For number and date formats. */
    locales?: Intl.LocalesArgument | undefined;
    /** Row height in pixels. @defaultValue `28` */
    rowHeight?: number | undefined;
    /** Each column's width in pixels. Bindable: resizing a column writes it. @defaultValue `96` each */
    columnWidths?: number[] | undefined;
    labels?:
      | (Partial<Omit<SheetLabels, 'errorLabels'>> & {
          errorLabels?: Partial<SheetLabels['errorLabels']>;
        })
      | undefined;
  }

  let {
    sheet,
    label,
    frozen = { rows: 1, columns: 0 },
    formulaBar = true,
    readonly = false,
    onChange,
    locales,
    rowHeight = 28,
    columnWidths = $bindable(),
    labels: overrides,
    class: className,
    ...rest
  }: Props = $props();

  const id = $props.id();
  const ROW_HEADER = 48;
  const labels = $derived({
    ...defaultLabels,
    ...overrides,
    errorLabels: { ...defaultLabels.errorLabels, ...overrides?.errorLabels },
  });
  const format = $derived(formatters(locales));
  let announcement = $state('');
  const view = new SheetView({
    sheet: () => sheet,
    readonly: () => readonly,
    onChange: (changes) => onChange?.(changes),
    announce: (text) => (announcement = text),
    formatters: () => format,
    editedLabel: (ref, value) => labels.editedLabel(ref, value),
    selectionLabel: (start, end, cells) => labels.selectionLabel(start, end, cells),
  });
  /** Where an edit is typed: in its cell, or in the formula bar. */
  let editIn = $state<'cell' | 'bar'>('cell');
  let nameText = $state<string>();

  let grid = $state<HTMLElement>();
  let scroll = $state({ top: 0, left: 0 });
  let size = $state({ width: 0, height: 0 });
  let widths = $derived(columnWidths ?? Array.from({ length: sheet.columns }, () => 96));
  const columnOffsets = $derived(offsetsOf(widths));
  const rowOffsets = $derived(offsetsOf(Array.from({ length: sheet.rows }, () => rowHeight)));
  const frozenRows = $derived(Math.min(frozen.rows, sheet.rows));
  const frozenColumns = $derived(Math.min(frozen.columns, sheet.columns));
  const rowSpan = $derived(
    visibleSpan(rowOffsets, frozenRows, scroll.top, size.height - rowHeight),
  );
  const columnSpan = $derived(
    visibleSpan(columnOffsets, frozenColumns, scroll.left, size.width - ROW_HEADER),
  );
  const range = (start: number, end: number): number[] =>
    Array.from({ length: Math.max(0, end - start) }, (_, i) => start + i);
  const shownRows = $derived([...range(0, frozenRows), ...range(rowSpan.first, rowSpan.end)]);
  const shownColumns = $derived([
    ...range(0, frozenColumns),
    ...range(columnSpan.first, columnSpan.end),
  ]);
  const totalWidth = $derived(ROW_HEADER + (columnOffsets.at(-1) ?? 0));

  const cellId = ({ row, column }: Address): string => `${id}-${row}-${column}`;
  const activeInput = $derived((view.version, sheet.input(view.active)));
  const barText = $derived(view.editing === undefined ? activeInput : view.draft);

  const watch: Attachment = () => sheet.subscribe(() => view.version++);

  const measure: Attachment<HTMLElement> = (element) => {
    const observer = new ResizeObserver(() => {
      size = { width: element.clientWidth, height: element.clientHeight };
    });
    observer.observe(element);
    return () => observer.disconnect();
  };

  const revealActive = (): void => {
    if (!grid) {
      return;
    }
    grid.scrollTop = reveal(
      rowOffsets,
      frozenRows,
      view.active.row,
      grid.scrollTop,
      grid.clientHeight - rowHeight,
    );
    grid.scrollLeft = reveal(
      columnOffsets,
      frozenColumns,
      view.active.column,
      grid.scrollLeft,
      grid.clientWidth - ROW_HEADER,
    );
  };

  const resize = (column: number, width: number): void => {
    widths = widths.with(column, Math.max(32, Math.round(width)));
    columnWidths = widths;
  };

  const onkeydown = (event: KeyboardEvent): void => {
    if (view.editing !== undefined || event.target !== grid) {
      return;
    }
    const action = gridAction(event, {
      active: view.active,
      rows: sheet.rows,
      columns: sheet.columns,
      page: Math.max(1, Math.floor((size.height - rowHeight) / rowHeight) - 1),
      filled: (address) => sheet.filled(address),
    });
    if (!action) {
      return;
    }
    event.preventDefault();
    if (action.kind === 'resize') {
      resize(view.active.column, (widths[view.active.column] ?? 96) + action.by);
      return;
    }
    editIn = 'cell';
    if (view.perform(action) === 'moved') {
      revealActive();
    }
  };

  const finish = (step: Address | undefined): void => {
    if (step) {
      view.commit(step);
    } else {
      view.cancel();
    }
    editIn = 'cell';
    revealActive();
    grid?.focus();
  };

  const onEditorKey = (event: KeyboardEvent): void => {
    const action = editorAction(event, view.editing ?? 'edit');
    if (action) {
      event.preventDefault();
      finish(action === 'cancel' ? undefined : action.commit);
    }
  };

  const focusEditor: Attachment<HTMLInputElement> = (input) => {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  };

  const cellAt = (target: EventTarget | null): Address | undefined => {
    const cell = target instanceof Element ? target.closest<HTMLElement>('[data-row]') : null;
    return cell
      ? { row: Number(cell.dataset['row']), column: Number(cell.dataset['column']) }
      : undefined;
  };

  let dragging = false;
  const onpointerdown = (event: PointerEvent): void => {
    const address = cellAt(event.target);
    if (!address || event.button !== 0 || view.editing !== undefined) {
      return;
    }
    event.preventDefault();
    grid?.focus();
    view.moveTo(address, event.shiftKey);
    dragging = true;
  };
  const onpointermove = (event: PointerEvent): void => {
    const address = dragging
      ? cellAt(document.elementFromPoint(event.clientX, event.clientY))
      : undefined;
    if (address && (address.row !== view.active.row || address.column !== view.active.column)) {
      view.moveTo(address, true);
    }
  };

  const startResize = (column: number) => (event: PointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    if (!(handle instanceof HTMLElement)) {
      return;
    }
    handle.setPointerCapture(event.pointerId);
    const from = event.clientX;
    const start = widths[column] ?? 96;
    const move = (next: PointerEvent): void => resize(column, start + next.clientX - from);
    const stop = (): void => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', stop);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', stop);
  };

  const jump = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      nameText = undefined;
      grid?.focus();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = parseRange(nameText ?? '');
      if (target && target.end.row < sheet.rows && target.end.column < sheet.columns) {
        view.select(target);
        nameText = undefined;
        revealActive();
        grid?.focus();
      }
    }
  };

  const onBarInput = (event: Event & { currentTarget: HTMLInputElement }): void => {
    if (view.editing === undefined) {
      if (!view.startEdit('edit', event.currentTarget.value)) {
        event.currentTarget.value = activeInput;
        return;
      }
      editIn = 'bar';
    } else {
      view.draft = event.currentTarget.value;
    }
  };

  const onBarKey = (event: KeyboardEvent): void => {
    if (
      view.editing !== undefined &&
      (event.key === 'Enter' || event.key === 'Escape' || event.key === 'Tab')
    ) {
      onEditorKey(event);
    } else if (event.key === 'Escape') {
      grid?.focus();
    }
  };

  const clipboard = (kind: 'copy' | 'cut' | 'paste') => (event: ClipboardEvent) => {
    if (view.editing !== undefined || !event.clipboardData) {
      return;
    }
    event.preventDefault();
    if (kind === 'paste') {
      view.paste(event.clipboardData.getData('text/plain'));
      return;
    }
    event.clipboardData.setData('text/plain', view.copyText());
    if (kind === 'cut') {
      view.clear();
    }
  };

  const frozenColumnClass = (column: number): string | false =>
    column < frozenColumns && 'sheet-frozen-column';
  const frozenRowClass = (row: number): string | false => row < frozenRows && 'sheet-frozen-row';
  const sticky = (column: number): string | undefined =>
    column < frozenColumns ? `${ROW_HEADER + (columnOffsets[column] ?? 0)}px` : undefined;
</script>

{#snippet cell(row: number, column: number)}
  {const address = $derived({ row, column })}
  {const value = $derived((view.version, sheet.get(address)))}
  {const active = $derived(row === view.active.row && column === view.active.column)}
  {const ref = $derived(formatAddress(address))}
  {const formula = $derived((view.version, sheet.formula(address)))}
  <!-- The grid keeps focus and points at the active cell with aria-activedescendant, so cells take no tab stop. -->
  <!-- svelte-ignore a11y_interactive_supports_focus, a11y_role_supports_aria_props -->
  <div
    role="gridcell"
    id={cellId(address)}
    data-row={row}
    data-column={column}
    aria-colindex={column + 2}
    aria-selected={view.isSelected(address)}
    aria-label={isError(value) ? labels.errorLabels[value.code] : undefined}
    {...describe(labels.cellDescription(ref, formula))}
    class={[
      'sheet-cell border-base-300 bg-base-100',
      view.isSelected(address) && 'sheet-selected bg-primary/10',
      active && 'sheet-active outline-primary',
      isNumeric(value) && 'sheet-number',
      isError(value) && 'text-error',
      frozenColumnClass(column),
    ]}
    style:width="{widths[column]}px"
    style:left={sticky(column)}
    ondblclick={() => view.startEdit('edit') && (editIn = 'cell')}
  >
    {#if active && view.editing !== undefined && editIn === 'cell'}
      <input
        class="sheet-editor bg-base-100"
        aria-label={ref}
        bind:value={view.draft}
        onkeydown={onEditorKey}
        onblur={() => view.editing !== undefined && editIn === 'cell' && view.commit()}
        {@attach focusEditor}
      />
    {:else if active && view.editing !== undefined}
      {view.draft}
    {:else}
      {displayValue(value, format)}
    {/if}
  </div>
{/snippet}

{#snippet spacer(width: number)}
  {#if width > 0}<div aria-hidden="true" style:flex="0 0 {width}px"></div>{/if}
{/snippet}

{#snippet cells(row: number)}
  {#each shownColumns.slice(0, frozenColumns) as column (column)}
    {@render cell(row, column)}
  {/each}
  {@render spacer((columnOffsets[columnSpan.first] ?? 0) - (columnOffsets[frozenColumns] ?? 0))}
  {#each shownColumns.slice(frozenColumns) as column (column)}
    {@render cell(row, column)}
  {/each}
{/snippet}

<section {...rest} class={['sheet', className]} {@attach watch}>
  {#if formulaBar}
    <div class="sheet-bar border-base-300">
      <input
        class="input input-sm sheet-name"
        aria-label={labels.nameBoxLabel}
        value={nameText ?? formatRange(view.selection)}
        oninput={(event) => (nameText = event.currentTarget.value)}
        onkeydown={jump}
        onblur={() => (nameText = undefined)}
      />
      <input
        class="input input-sm sheet-formula"
        aria-label={labels.formulaBarLabel}
        value={barText}
        {readonly}
        oninput={onBarInput}
        onkeydown={onBarKey}
        onblur={() => editIn === 'bar' && view.editing !== undefined && view.commit()}
      />
    </div>
  {/if}
  <div
    bind:this={grid}
    role="grid"
    tabindex="0"
    aria-label={label}
    aria-rowcount={sheet.rows + 1}
    aria-colcount={sheet.columns + 1}
    aria-multiselectable="true"
    aria-readonly={readonly || undefined}
    aria-activedescendant={view.editing === undefined ? cellId(view.active) : undefined}
    class="sheet-grid focus-visible:outline-primary outline-hidden focus-visible:outline-2"
    {onkeydown}
    {onpointerdown}
    {onpointermove}
    onpointerup={() => (dragging = false)}
    oncopy={clipboard('copy')}
    oncut={clipboard('cut')}
    onpaste={clipboard('paste')}
    onscroll={(event) =>
      (scroll = { top: event.currentTarget.scrollTop, left: event.currentTarget.scrollLeft })
    }
    {@attach measure}
  >
    <div
      role="row"
      aria-rowindex={1}
      class="sheet-row sheet-header-row"
      style:width="{totalWidth}px"
      style:height="{rowHeight}px"
    >
      <div role="columnheader" class="sheet-corner bg-base-200 border-base-300">
        <span class="sheet-hidden">{labels.rowHeaderLabel}</span>
      </div>
      {#each shownColumns as column, index (column)}
        {#if index === frozenColumns}
          {@render spacer(
            (columnOffsets[columnSpan.first] ?? 0) - (columnOffsets[frozenColumns] ?? 0),
          )}
        {/if}
        <div
          role="columnheader"
          aria-colindex={column + 2}
          class={['sheet-column-header bg-base-200 border-base-300', frozenColumnClass(column)]}
          style:width="{widths[column]}px"
          style:left={sticky(column)}
        >
          {columnName(column)}
          <span
            aria-hidden="true"
            title={labels.resizeColumnLabel(columnName(column))}
            class="sheet-resize"
            onpointerdown={startResize(column)}
          ></span>
        </div>
      {/each}
    </div>
    {#each shownRows as row, index (row)}
      {#if index === frozenRows}
        <div aria-hidden="true" style:height="{(rowSpan.first - frozenRows) * rowHeight}px"></div>
      {/if}
      <div
        role="row"
        aria-rowindex={row + 2}
        class={['sheet-row', frozenRowClass(row)]}
        style:width="{totalWidth}px"
        style:height="{rowHeight}px"
        style:top={row < frozenRows ? `${(row + 1) * rowHeight}px` : undefined}
      >
        <div role="rowheader" class="sheet-row-header bg-base-200 border-base-300">{row + 1}</div>
        {@render cells(row)}
      </div>
    {/each}
    <div aria-hidden="true" style:height="{(sheet.rows - rowSpan.end) * rowHeight}px"></div>
  </div>
  <div role="status" class="sheet-announcer">{announcement}</div>
</section>

<style>
  .sheet {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .sheet-bar {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-bottom-width: 1px;
  }

  .sheet-name {
    flex: 0 0 7rem;
  }

  .sheet-formula {
    flex: 1 1 auto;
    font-family: ui-monospace, monospace;
  }

  .sheet-grid {
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
    position: relative;
    font-variant-numeric: tabular-nums;
  }

  .sheet-row {
    display: flex;
  }

  .sheet-header-row {
    position: sticky;
    top: 0;
    z-index: 3;
  }

  .sheet-frozen-row {
    position: sticky;
    z-index: 2;
  }

  .sheet-corner,
  .sheet-row-header {
    position: sticky;
    left: 0;
    z-index: 1;
    flex: 0 0 48px;
    border-right-width: 1px;
    border-bottom-width: 1px;
    text-align: center;
  }

  .sheet-corner {
    z-index: 4;
  }

  .sheet-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .sheet-column-header,
  .sheet-cell {
    flex: 0 0 auto;
    position: relative;
    box-sizing: border-box;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    padding: 0 4px;
    border-right-width: 1px;
    border-bottom-width: 1px;
    line-height: 27px;
  }

  .sheet-column-header {
    text-align: center;
  }

  .sheet-frozen-column {
    position: sticky;
    z-index: 1;
  }

  .sheet-number {
    text-align: end;
  }

  .sheet-active {
    outline-width: 2px;
    outline-style: solid;
    outline-offset: -2px;
  }

  @media (forced-colors: active) {
    .sheet-selected {
      outline: 1px dashed Highlight;
      outline-offset: -1px;
    }

    .sheet-active {
      outline: 2px solid Highlight;
    }
  }

  .sheet-editor {
    position: absolute;
    inset: 0;
    width: 100%;
    padding: 0 4px;
    border: 0;
    font: inherit;
    outline: 2px solid currentColor;
    outline-offset: -2px;
  }

  .sheet-resize {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 6px;
    cursor: col-resize;
    touch-action: none;
  }

  .sheet-announcer {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
