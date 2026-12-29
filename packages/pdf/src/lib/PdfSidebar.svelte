<!-- @component A `PdfViewer`'s sidebar: the bookmarks, then a thumbnail per page. -->
<script lang="ts">
  import type { PDFDocumentProxy } from 'pdfjs-dist';
  import type { OutlineEntry } from './document.ts';
  import type { PdfLabels } from './labels.ts';
  import PdfOutline from './PdfOutline.svelte';
  import PdfThumbnail from './PdfThumbnail.svelte';

  interface Props {
    doc: PDFDocumentProxy;
    labels: PdfLabels;
    page: number;
    outline: readonly OutlineEntry[] | undefined;
    thumbnails: boolean;
    onselect: (page: number) => void;
  }

  let { doc, labels, page, outline, thumbnails, onselect }: Props = $props();
</script>

<div
  class="border-base-300 bg-base-200 flex w-40 shrink-0 flex-col gap-3 overflow-y-auto border-e p-2"
>
  {#if outline && outline.length > 0}
    <nav aria-label={labels.outlineLabel}>
      <h2 class="px-2 pb-1 text-xs font-semibold uppercase">{labels.outlineLabel}</h2>
      <PdfOutline entries={outline} {onselect} />
    </nav>
  {/if}
  {#if thumbnails}
    <nav aria-label={labels.thumbnailsLabel}>
      <h2 class="px-2 pb-1 text-xs font-semibold uppercase">{labels.thumbnailsLabel}</h2>
      <ol class="flex flex-col gap-2">
        {#each { length: doc.numPages }, index (index)}
          <PdfThumbnail
            {doc}
            number={index + 1}
            label={labels.pageLabel(index + 1, doc.numPages)}
            current={page === index + 1}
            {onselect}
          />
        {/each}
      </ol>
    </nav>
  {/if}
</div>
