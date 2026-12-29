<script lang="ts">
  // oxlint-disable-next-line import/default -- Vite's `?url` import gives the file's URL, not the module.
  import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
  import type { ComponentProps } from 'svelte';
  import PdfViewer from '../../src/lib/PdfViewer.svelte';

  let {
    page = $bindable(1),
    ...props
  }: Omit<ComponentProps<typeof PdfViewer>, 'workerSrc'> = $props();
</script>

<PdfViewer {workerSrc} style="width: 720px; height: 640px;" bind:page {...props} />
<span data-testid="page">{page}</span>
