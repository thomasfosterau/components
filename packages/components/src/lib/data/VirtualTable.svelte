<!-- @component
A table of thousands of rows that mounts only the rows in or near the viewport, with every row's place in the whole stated through `aria-rowcount` and `aria-rowindex`.
-->
<!--
  VirtualTable — `VirtualList`'s windowing for tabular data: a real
  `<table>` whose `<tbody>` holds only the rows in the viewport plus
  `overscan` either side, with an `aria-hidden` spacer row above and below
  so the scrollbar is the whole table's. It shares `VirtualWindow` with
  `VirtualList` and the virtual `DataGrid`.

  For a table the page already pages (`Table`), or one with sorting,
  filtering and editing (`DataGrid`), use those; this is the plain shape for
  a long read-only table, such as a CSV preview or an observation log.

  ARIA contract:

  - The `<table>` is named by `label` and states `aria-rowcount`: the header
    row plus `total ?? items.length`, so "row 4,312 of 10,001" is announced
    with thirty rows in the DOM.
  - The header row is `aria-rowindex="1"`; each body row's is its place in
    the whole, counting the header.
  - Spacer rows are `aria-hidden` and hold one cell spanning every column.
  - `aria-busy` reflects `busy`.
  - Focus retention: the row holding focus (or a cell or control in it)
    stays mounted however far the reader scrolls, until focus leaves it.

  Layout: `head` renders the header cells (`<th scope="col">`) and `row` a
  row's cells (`<td>`); this component owns the `<tr>`s. The header is
  sticky inside the scroller, so give it a background through `headClass`.
  Fixed rows (`measure` off) are `estimateSize` tall; measured rows are
  observed by their border box.
-->
<script lang="ts" generics="T">
  import { onMount, untrack, type Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import type { HTMLAttributes } from 'svelte/elements';
  import { VirtualWindow, type VirtualKey } from './virtual.svelte.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** The whole table's rows; only a window of them is rendered. */
    items: readonly T[];
    /** Stable, unique identity per row — what keeps focus and measurements across scrolling. */
    key: (item: T, index: number) => VirtualKey;
    /** The header row's cells: `<th scope="col">`s. */
    head: Snippet<[]>;
    /** One row's cells: `<td>`s. */
    row: Snippet<[T, { index: number }]>;
    /** The table's accessible name. */
    label: string;
    /** How many columns the table has, so a spacer row's one cell spans them all. */
    columns: number;
    /**
     * Each row's height in px, or the estimate for a row not yet measured.
     * @defaultValue `40`
     */
    estimateSize?: number | undefined;
    /**
     * Measure each rendered row instead of fixing its height.
     * @defaultValue `false`
     */
    measure?: boolean | undefined;
    /**
     * Rows rendered beyond each edge of the viewport.
     * @defaultValue `6`
     */
    overscan?: number | undefined;
    /** The whole collection's size when larger than `items` (more pages exist), for `aria-rowcount`. */
    total?: number | undefined;
    /**
     * A fetch for more rows is in flight — `aria-busy`.
     * @defaultValue `false`
     */
    busy?: boolean | undefined;
    /** Classes on the `<table>`, merged after daisyUI's `table`. */
    tableClass?: string | undefined;
    /**
     * Classes on the sticky `<thead>`; give it a background.
     * @defaultValue `'bg-base-100'`
     */
    headClass?: string | undefined;
  }

  let {
    items,
    key: keyOf,
    head,
    row,
    label,
    columns,
    estimateSize = 40,
    measure = false,
    overscan = 6,
    total,
    busy = false,
    tableClass,
    headClass = 'bg-base-100',
    class: className,
    ...rest
  }: Props = $props();

  type Part =
    | { readonly kind: 'row'; readonly id: string; readonly item: T; readonly index: number }
    | { readonly kind: 'spacer'; readonly id: string; readonly size: number };

  let viewport: HTMLDivElement | undefined = $state();
  let body: HTMLTableSectionElement | undefined = $state();
  let header: HTMLTableSectionElement | undefined = $state();
  /** The key of the row holding focus, kept rendered until focus leaves it. */
  let pinnedKey = $state<VirtualKey | undefined>();

  const keys = $derived(items.map((item, index) => keyOf(item, index)));
  const indexByKey = $derived(new Map(keys.map((rowKey, index) => [rowKey, index])));
  const rowCount = $derived((total ?? items.length) + 1);
  const rowHeight = $derived(measure ? undefined : `${estimateSize}px`);

  const view = new VirtualWindow({
    count: () => items.length,
    keyAt: (index) => keys[index] ?? index,
    estimateSize: () => estimateSize,
    overscan: () => overscan,
    measure: () => measure,
  });

  const parts = $derived.by((): readonly Part[] => {
    const pinned = pinnedKey === undefined ? undefined : indexByKey.get(pinnedKey);
    return view.parts(pinned).flatMap((part, position): Part[] => {
      if (part.kind === 'spacer') return [{ kind: 'spacer', id: `s${position}`, size: part.size }];
      const item = items[part.index];
      if (item === undefined) return [];
      return [{ kind: 'row', id: `r${String(keys[part.index])}`, item, index: part.index }];
    });
  });

  /** Read the viewport's position relative to the body into the window, below the sticky header. */
  function update(): void {
    if (viewport === undefined || body === undefined) return;
    const headSize = header?.offsetHeight ?? 0;
    view.viewportSize = Math.max(0, viewport.clientHeight - headSize);
    view.scrollOffset =
      viewport.getBoundingClientRect().top +
      viewport.clientTop +
      headSize -
      body.getBoundingClientRect().top;
  }

  const track: Attachment<HTMLDivElement> = (node) => {
    update();
    const onChange = (): void => update();
    node.addEventListener('scroll', onChange, { passive: true });
    const resize = new ResizeObserver(onChange);
    resize.observe(node);
    return () => {
      node.removeEventListener('scroll', onChange);
      resize.disconnect();
    };
  };

  // One observer for every measured row; each row's key rides on its node.
  let sizeObserver: ResizeObserver | undefined;
  const observedKeys = new WeakMap<Element, VirtualKey>();

  function measured(rowKey: VirtualKey): Attachment<HTMLElement> {
    return (node) => {
      sizeObserver ??= new ResizeObserver((entries) => {
        const sizes = entries.map((entry) => ({
          key: observedKeys.get(entry.target),
          size: entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height,
        }));
        // Applied next frame, as in `VirtualList`: re-laying out inside the
        // observer's callback is the "ResizeObserver loop" error.
        requestAnimationFrame(() => {
          for (const { key: observedKey, size } of sizes) {
            if (observedKey !== undefined) view.setSize(observedKey, size);
          }
        });
      });
      observedKeys.set(node, rowKey);
      sizeObserver.observe(node);
      return () => sizeObserver?.unobserve(node);
    };
  }

  onMount(() => () => sizeObserver?.disconnect());

  /** Pin whichever row now holds focus, or none. */
  function syncPin(): void {
    const found = document.activeElement?.closest('tr[data-index]');
    const index =
      found instanceof HTMLElement && found.parentElement === body
        ? Number(found.dataset['index'])
        : undefined;
    pinnedKey = index === undefined ? undefined : keys[index];
  }

  function onfocusout(): void {
    // Focus is mid-move during `focusout`; read where it landed afterwards.
    queueMicrotask(() => untrack(syncPin));
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  {...rest}
  bind:this={viewport}
  {@attach track}
  role="group"
  aria-label={label}
  tabindex="0"
  class={className}
  style:overflow="auto"
  style:overflow-anchor="none"
>
  <!-- No spacing between rows: the window's offsets are the rows' heights alone. -->
  <table
    class={['table', tableClass]}
    style:border-spacing="0"
    aria-label={label}
    aria-rowcount={rowCount}
    aria-busy={busy}
  >
    <thead
      bind:this={header}
      class={headClass}
      style:position="sticky"
      style:top="0"
      style:z-index="1"
    >
      <tr aria-rowindex={1}>
        {@render head()}
      </tr>
    </thead>
    <tbody bind:this={body} onfocusin={syncPin} {onfocusout}>
      {#each parts as part (part.id)}
        {#if part.kind === 'spacer'}
          <tr aria-hidden="true" style:height="{part.size}px">
            <td colspan={columns} style:padding="0" style:border="0"></td>
          </tr>
        {:else}
          <tr
            data-index={part.index}
            aria-rowindex={part.index + 2}
            style:height={rowHeight}
            {@attach measure ? measured(keys[part.index] ?? part.index) : undefined}
          >
            {@render row(part.item, { index: part.index })}
          </tr>
        {/if}
      {/each}
    </tbody>
  </table>
</div>
