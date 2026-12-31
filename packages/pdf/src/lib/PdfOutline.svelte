<!-- @component A level of a `PdfViewer`'s bookmarks: a nested list of buttons that open their pages. -->
<script lang="ts">
  // oxlint-disable-next-line import/no-self-import -- the outline is a tree, so each level renders the next.
  import Self from './PdfOutline.svelte';
  import type { OutlineEntry } from './document.ts';

  interface Props {
    entries: readonly OutlineEntry[];
    onselect: (page: number) => void;
  }

  let { entries, onselect }: Props = $props();
</script>

<ul class="ps-3 first:ps-0">
  {#each entries as entry, index (index)}
    <li>
      {#if entry.page !== undefined}
        {const page = $derived(entry.page)}
        <button
          type="button"
          class="hover:bg-base-200 w-full rounded px-2 py-1 text-start text-sm outline-hidden focus-visible:outline-2"
          onclick={() => onselect(page)}
        >
          {entry.title}
        </button>
      {:else}
        <span class="block px-2 py-1 text-sm">{entry.title}</span>
      {/if}
      {#if entry.children.length > 0}
        <Self entries={entry.children} {onselect} />
      {/if}
    </li>
  {/each}
</ul>
