<!-- @component A `PdfViewer`'s toolbar: pages, zoom, search, the sidebar, download and print. Left and Right move between its buttons. -->
<script lang="ts">
  import {
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    Download,
    Minus,
    PanelLeft,
    Plus,
    Printer,
  } from '@lucide/svelte';
  import type { PdfZoom } from './document.ts';
  import type { PdfLabels } from './labels.ts';
  import { zoomChoice, zoomChoices, moveFocus } from './toolbar.ts';

  interface Props {
    labels: PdfLabels;
    page: number;
    total: number;
    zoom: PdfZoom;
    scale: number;
    search: boolean;
    query: string;
    status: string;
    sidebar: boolean | undefined;
    download: boolean;
    print: boolean;
    ongotopage: (page: number) => void;
    onzoom: (zoom: PdfZoom) => void;
    onstepzoom: (direction: 1 | -1) => void;
    onquery: (query: string) => void;
    onmatch: (direction: 1 | -1) => void;
    onsidebar: () => void;
    ondownload: () => void;
    onprint: () => void;
  }

  let {
    labels,
    page,
    total,
    zoom,
    scale,
    search,
    query,
    status,
    sidebar,
    download,
    print,
    ongotopage,
    onzoom,
    onstepzoom,
    onquery,
    onmatch,
    onsidebar,
    ondownload,
    onprint,
  }: Props = $props();

  const id = $props.id();
  const choices = $derived(zoomChoices(labels));
  const button = 'btn btn-ghost btn-sm btn-square';

  const commit = (input: HTMLInputElement): void => {
    const value = Math.round(input.valueAsNumber);
    if (Number.isFinite(value) && value >= 1 && value <= total) {
      ongotopage(value);
    } else {
      input.value = String(page);
    }
  };
</script>

<div
  role="toolbar"
  aria-label={labels.toolbarLabel}
  tabindex="-1"
  class="border-base-300 bg-base-200 flex flex-wrap items-center gap-1 border-b p-1"
  onkeydown={moveFocus}
>
  {#if sidebar !== undefined}
    <button
      type="button"
      class={button}
      aria-label={labels.sidebarLabel}
      aria-pressed={sidebar}
      onclick={onsidebar}
    >
      <PanelLeft class="size-4" aria-hidden="true" />
    </button>
  {/if}
  <button
    type="button"
    class={button}
    aria-label={labels.previousPageLabel}
    disabled={page <= 1}
    onclick={() => ongotopage(page - 1)}
  >
    <ChevronLeft class="size-4" aria-hidden="true" />
  </button>
  <button
    type="button"
    class={button}
    aria-label={labels.nextPageLabel}
    disabled={page >= total}
    onclick={() => ongotopage(page + 1)}
  >
    <ChevronRight class="size-4" aria-hidden="true" />
  </button>
  <label class="flex items-center gap-1 text-sm">
    <span class="sr-only">{labels.pageNumberLabel}</span>
    <input
      type="number"
      class="input input-sm w-16"
      min="1"
      max={total}
      value={page}
      aria-label={labels.pageNumberLabel}
      onkeydown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          commit(event.currentTarget);
        }
      }}
      onchange={(event) => commit(event.currentTarget)}
    />
    <span aria-hidden="true">{labels.pageCountLabel(total)}</span>
  </label>
  <span class="mx-1"></span>
  <button
    type="button"
    class={button}
    aria-label={labels.zoomOutLabel}
    onclick={() => onstepzoom(-1)}
  >
    <Minus class="size-4" aria-hidden="true" />
  </button>
  <select
    class="select select-sm w-32"
    aria-label={labels.zoomLabel}
    value={zoomChoice(zoom, scale)}
    onchange={(event) =>
      onzoom(choices.find((choice) => choice.value === event.currentTarget.value)?.zoom ?? zoom)
    }
  >
    {#each choices as choice (choice.value)}
      <option value={choice.value}>{choice.label}</option>
    {/each}
    {#if typeof zoom === 'number' && !choices.some((choice) => choice.zoom === zoom)}
      <option value={zoomChoice(zoom, scale)}>{Math.round(zoom * 100)}%</option>
    {/if}
  </select>
  <button
    type="button"
    class={button}
    aria-label={labels.zoomInLabel}
    onclick={() => onstepzoom(1)}
  >
    <Plus class="size-4" aria-hidden="true" />
  </button>
  {#if search}
    <span class="mx-1"></span>
    <input
      id="{id}-search"
      type="search"
      class="input input-sm w-44"
      aria-label={labels.searchLabel}
      aria-describedby="{id}-status"
      placeholder={labels.searchLabel}
      value={query}
      oninput={(event) => onquery(event.currentTarget.value)}
      onkeydown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          onmatch(event.shiftKey ? -1 : 1);
        }
      }}
    />
    <button
      type="button"
      class={button}
      aria-label={labels.previousMatchLabel}
      onclick={() => onmatch(-1)}
    >
      <ChevronUp class="size-4" aria-hidden="true" />
    </button>
    <button
      type="button"
      class={button}
      aria-label={labels.nextMatchLabel}
      onclick={() => onmatch(1)}
    >
      <ChevronDown class="size-4" aria-hidden="true" />
    </button>
    <span id="{id}-status" role="status" class="min-w-20 text-sm">{status}</span>
  {/if}
  <span class="flex-1"></span>
  {#if download}
    <button type="button" class={button} aria-label={labels.downloadLabel} onclick={ondownload}>
      <Download class="size-4" aria-hidden="true" />
    </button>
  {/if}
  {#if print}
    <button type="button" class={button} aria-label={labels.printLabel} onclick={onprint}>
      <Printer class="size-4" aria-hidden="true" />
    </button>
  {/if}
</div>
