<!-- @component One page of a `PdfViewer`: a group with the drawn page (hidden from assistive technology), its text layer and its links. Draws only while `near`. -->
<script lang="ts">
  import type { PDFDocumentProxy } from 'pdfjs-dist';
  import type { Attachment } from 'svelte/attachments';
  import { CSS_UNITS, safeHref, type Match, type PageLink, type Size } from './document.ts';
  import { markMatches } from './highlight.ts';
  import { renderPage } from './render.ts';

  interface Props {
    doc: PDFDocumentProxy;
    number: number;
    label: string;
    /** In PDF points. */
    size: Size;
    scale: number;
    near: boolean;
    /** This page's text items, once read. */
    items: readonly string[] | undefined;
    matches: readonly Match[];
    current: Match | undefined;
    goToPageLabel: (page: number) => string;
    onnavigate: (page: number) => void;
    onerror: (error: Error) => void;
    /** The page's group, for scrolling and focus. */
    element?: HTMLElement | undefined;
  }

  let {
    doc,
    number,
    label,
    size,
    scale,
    near,
    items,
    matches,
    current,
    goToPageLabel,
    onnavigate,
    onerror,
    element = $bindable(),
  }: Props = $props();

  let canvas = $state<HTMLCanvasElement>();
  let spans = $state.raw<readonly HTMLElement[]>([]);
  let links = $state.raw<readonly PageLink[]>([]);

  const width = $derived(size.width * scale * CSS_UNITS);
  const height = $derived(size.height * scale * CSS_UNITS);

  const draw: Attachment<HTMLElement> = (textLayer) => {
    if (!near || !canvas) {
      return;
    }
    const controller = new AbortController();
    const target = canvas;
    void (async () => {
      try {
        const rendered = await renderPage(
          doc,
          number,
          scale,
          { canvas: target, textLayer },
          controller.signal,
        );
        if (rendered) {
          spans = rendered.spans;
          links = rendered.links;
        }
      } catch (error) {
        onerror(error instanceof Error ? error : new Error(String(error)));
      }
    })();
    return () => {
      controller.abort();
      spans = [];
      links = [];
    };
  };

  const marks: Attachment<HTMLElement> = () => {
    if (spans.length === 0 || !items) {
      return;
    }
    markMatches(spans, items, matches, current)?.scrollIntoView({
      block: 'center',
      inline: 'nearest',
    });
  };
</script>

<div
  bind:this={element}
  role="group"
  aria-label={label}
  tabindex="-1"
  class="pdf-page bg-base-100 shadow-md outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2"
  style:width="{width}px"
  style:height="{height}px"
  style:--total-scale-factor={scale * CSS_UNITS}
  {@attach marks}
>
  <canvas
    bind:this={canvas}
    aria-hidden="true"
    style:visibility={near ? undefined : 'hidden'}
  ></canvas>
  <div class="textLayer" {@attach draw}></div>
  {#each links as link, index (index)}
    {#if safeHref(link.href) !== undefined}
      <a
        href={safeHref(link.href)}
        target="_blank"
        rel="noopener noreferrer"
        class="pdf-link"
        style:left="{link.left}px"
        style:top="{link.top}px"
        style:width="{link.width}px"
        style:height="{link.height}px"
      >
        {link.href}
      </a>
    {:else if link.page !== undefined}
      {const target = $derived(link.page)}
      <a
        href="#page={target}"
        class="pdf-link"
        style:left="{link.left}px"
        style:top="{link.top}px"
        style:width="{link.width}px"
        style:height="{link.height}px"
        onclick={(event) => {
          event.preventDefault();
          onnavigate(target);
        }}
      >
        {goToPageLabel(target)}
      </a>
    {/if}
  {/each}
</div>

<style>
  .pdf-page {
    position: relative;
    margin-inline: auto;
    --scale-round-x: 1px;
    --scale-round-y: 1px;
  }

  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  /* The text layer: transparent text laid over the canvas, as pdf.js's viewer styles it. */
  .textLayer {
    position: absolute;
    inset: 0;
    overflow: clip;
    line-height: 1;
    text-align: initial;
    text-size-adjust: none;
    forced-color-adjust: none;
    transform-origin: 0 0;
    caret-color: CanvasText;
    z-index: 0;
    --min-font-size: 1;
    --text-scale-factor: calc(var(--total-scale-factor) * var(--min-font-size));
    --min-font-size-inv: calc(1 / var(--min-font-size));
  }

  .textLayer :global(:is(span, br)) {
    color: transparent;
    position: absolute;
    white-space: pre;
    cursor: text;
    transform-origin: 0% 0%;
  }

  .textLayer :global(span:not(.markedContent)) {
    --font-height: 0;
    --scale-x: 1;
    --rotate: 0deg;
    font-size: calc(var(--text-scale-factor) * var(--font-height));
    transform: rotate(var(--rotate)) scaleX(var(--scale-x)) scale(var(--min-font-size-inv));
    z-index: 1;
  }

  .textLayer :global(.markedContent) {
    display: contents;
  }

  .textLayer :global(::selection) {
    background: color-mix(in srgb, Highlight 35%, transparent);
  }

  .textLayer :global(mark) {
    color: transparent;
    background: color-mix(in srgb, var(--color-warning) 45%, transparent);
    outline: 1px solid var(--color-warning-content);
    border-radius: 2px;
  }

  .textLayer :global(mark[data-current]) {
    background: color-mix(in srgb, var(--color-accent) 55%, transparent);
    outline: 2px solid var(--color-accent-content);
  }

  @media (forced-colors: active) {
    .textLayer :global(mark) {
      outline: 1px solid CanvasText;
    }

    .textLayer :global(mark[data-current]) {
      outline: 3px solid Highlight;
    }
  }

  .pdf-link {
    position: absolute;
    z-index: 2;
    color: transparent;
    overflow: hidden;
    white-space: nowrap;
  }

  .pdf-link:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 1px;
  }

  @media (forced-colors: active) {
    .pdf-link:focus-visible {
      outline-color: Highlight;
    }
  }
</style>
