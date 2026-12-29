<!-- @component A page's thumbnail button in a `PdfViewer`'s sidebar, drawn once it scrolls into view. -->
<script lang="ts">
  import type { PDFDocumentProxy } from 'pdfjs-dist';
  import type { Attachment } from 'svelte/attachments';
  import { renderThumbnail } from './render.ts';

  interface Props {
    doc: PDFDocumentProxy;
    number: number;
    label: string;
    current: boolean;
    onselect: (page: number) => void;
  }

  let { doc, number, label, current, onselect }: Props = $props();

  const WIDTH = 96;

  const draw: Attachment<HTMLCanvasElement> = (canvas) => {
    const controller = new AbortController();
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        observer.disconnect();
        void renderThumbnail(doc, number, WIDTH, canvas, controller.signal).catch(() => undefined);
      }
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  };
</script>

<li>
  <button
    type="button"
    aria-label={label}
    aria-current={current ? 'page' : undefined}
    class={[
      'flex w-full flex-col items-center gap-1 rounded p-1 text-xs outline-hidden focus-visible:outline-2',
      current
        ? 'bg-base-300 forced-colors:outline-2 forced-colors:outline-[Highlight]'
        : 'hover:bg-base-200',
    ]}
    onclick={() => onselect(number)}
  >
    <canvas
      {@attach draw}
      aria-hidden="true"
      class="bg-base-100 shadow"
      style:width="{WIDTH}px"
    ></canvas>
    <span aria-hidden="true">{number}</span>
  </button>
</li>
