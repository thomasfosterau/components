<!--
  @component
  A PDF viewer on pdf.js: pages with a selectable text layer, zoom, page
  navigation, search, bookmarks, thumbnails, download and print. A region named
  by `title`; the document area scrolls with the keyboard, and N / P (or J / K)
  move a page.
-->
<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { downloadDocument, fileName, pageForKey, printDocument } from './actions.ts';
  import { stepZoom, zoomScale, type PdfSource, type PdfZoom } from './document.ts';
  import { defaultLabels, type PdfLabels } from './labels.ts';
  import type { PasswordHandler } from './load.ts';
  import { watchPages } from './observe.ts';
  import PdfPage from './PdfPage.svelte';
  import PdfPasswordForm from './PdfPasswordForm.svelte';
  import PdfSidebar from './PdfSidebar.svelte';
  import PdfToolbar from './PdfToolbar.svelte';
  import { PdfDocumentState } from './viewer.svelte.ts';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
    /** A URL, the bytes, or a `Blob` such as an uploaded `File`. */
    src: PdfSource;
    /** The pdf.js worker's URL, such as `import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'` in Vite. */
    workerSrc: string;
    /**
     * The viewer's accessible name.
     * @defaultValue the document's title, else `labels.documentLabel`
     */
    title?: string | undefined;
    /** The 1-based page in view. Bindable. */
    page?: number | undefined;
    /**
     * A scale (`1` is 100%), or a fit to the document area. Bindable.
     * @defaultValue `'page-width'`
     */
    zoom?: PdfZoom | undefined;
    /** @defaultValue `true` */
    toolbar?: boolean | undefined;
    /** Thumbnails in the sidebar. @defaultValue `true` */
    thumbnails?: boolean | undefined;
    /** Bookmarks in the sidebar. @defaultValue `true` */
    outline?: boolean | undefined;
    /** @defaultValue `true` */
    search?: boolean | undefined;
    /** @defaultValue `true` */
    download?: boolean | undefined;
    /** @defaultValue `true` */
    print?: boolean | undefined;
    /** Whether the sidebar starts open. Bindable. @defaultValue `false` */
    sidebarOpen?: boolean | undefined;
    /**
     * Asks for an encrypted document's password; `retry` is true after a wrong
     * one, and `undefined` gives up. Without it the viewer shows a password form.
     */
    onPassword?: PasswordHandler | undefined;
    onLoad?: ((info: { pages: number; title?: string }) => void) | undefined;
    onError?: ((error: Error) => void) | undefined;
    /** Any of the viewer's strings, each with an English default. */
    labels?: Partial<PdfLabels> | undefined;
  }

  let {
    src,
    workerSrc,
    title,
    page = $bindable(1),
    zoom = $bindable('page-width'),
    toolbar = true,
    thumbnails = true,
    outline = true,
    search = true,
    download = true,
    print = true,
    sidebarOpen = $bindable(false),
    onPassword,
    onLoad,
    onError,
    labels: labelOverrides,
    class: className,
    ...rest
  }: Props = $props();

  const labels = $derived({ ...defaultLabels, ...labelOverrides });
  const pdf = new PdfDocumentState();
  const name = $derived(title ?? pdf.metadataTitle ?? labels.documentLabel);
  const total = $derived(pdf.sizes.length);
  const hasSidebar = $derived(thumbnails || (outline && pdf.outline.length > 0));

  let view = $state({ width: 0, height: 0 });
  let near = $state.raw<ReadonlySet<number>>(new Set());
  const pageElements: (HTMLElement | undefined)[] = $state([]);
  const scale = $derived(pdf.sizes[0] ? zoomScale(zoom, pdf.sizes[0], view) : 1);
  /** The page the viewer last showed, so an outside change to `page` can be told apart. */
  let shown = 1;

  const status = $derived(
    pdf.query.trim() === ''
      ? ''
      : pdf.matches.length === 0
        ? labels.noMatchesLabel
        : labels.matchesLabel(pdf.matchIndex + 1, pdf.matches.length),
  );

  // Reopens when `src` or `workerSrc` changes, not when a callback does.
  const load: Attachment = () => {
    const handler = untrack(() => onPassword);
    return pdf.load({
      src,
      workerSrc,
      onPassword: handler && ((retry) => handler(retry)),
      onLoad: (info) => onLoad?.(info),
      onError: (error) => onError?.(error),
    });
  };

  const goTo = (target: number, focus = true): void => {
    const element = pageElements[target - 1];
    shown = target;
    page = target;
    element?.scrollIntoView({ block: 'start' });
    if (focus) {
      element?.focus({ preventScroll: true });
    }
  };

  $effect(() => {
    if (page !== shown && pdf.status === 'ready') {
      goTo(page, false);
    }
  });

  const measure: Attachment<HTMLElement> = (element) => {
    const observer = new ResizeObserver(() => {
      view = { width: element.clientWidth, height: element.clientHeight };
    });
    observer.observe(element);
    const pages = watchPages(
      element,
      (inView) => (near = inView),
      (current) => {
        shown = current;
        page = current;
      },
    );
    watch = pages;
    return () => {
      observer.disconnect();
      pages.disconnect();
    };
  };
  let watch = $state.raw<ReturnType<typeof watchPages>>();

  const watched =
    (number: number): Attachment<HTMLElement> =>
    (element) =>
      watch?.observe(element, number);

  const onkeydown = (event: KeyboardEvent): void => {
    const target = pageForKey(event, page, total);
    if (target !== undefined && target !== page) {
      event.preventDefault();
      goTo(target);
    }
  };

  const statusHidden = $derived(pdf.status === 'ready' && !pdf.noText);
</script>

<!-- fallow-ignore-next-line complexity -->
<section
  {...rest}
  aria-label={name}
  class={['bg-base-300 flex flex-col overflow-hidden', className]}
  {@attach load}
>
  {#if toolbar && pdf.status === 'ready'}
    <PdfToolbar
      {labels}
      {page}
      {total}
      {zoom}
      {scale}
      {search}
      query={pdf.query}
      {status}
      sidebar={hasSidebar ? sidebarOpen : undefined}
      {download}
      {print}
      ongotopage={(target) => goTo(target)}
      onzoom={(next) => (zoom = next)}
      onstepzoom={(direction) => (zoom = stepZoom(scale, direction))}
      onquery={(query) => pdf.search(query)}
      onmatch={(direction) => pdf.step(direction)}
      onsidebar={() => (sidebarOpen = !sidebarOpen)}
      ondownload={() => pdf.doc && void downloadDocument(pdf.doc, fileName(src, name))}
      onprint={() => pdf.doc && void printDocument(pdf.doc)}
    />
  {/if}
  <div class="flex min-h-0 flex-1">
    {#if pdf.doc && hasSidebar && sidebarOpen}
      <PdfSidebar
        doc={pdf.doc}
        {labels}
        {page}
        outline={outline ? pdf.outline : undefined}
        {thumbnails}
        onselect={(target) => goTo(target)}
      />
    {/if}
    <!-- The scroll container takes focus so the keyboard can scroll it, and N / P move a page. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <div
      role="document"
      aria-label={name}
      tabindex="0"
      class="pdf-scroller min-w-0 flex-1 outline-hidden focus-visible:outline-2 focus-visible:-outline-offset-2"
      {onkeydown}
      {@attach measure}
    >
      {#if pdf.status === 'password'}
        <PdfPasswordForm
          retry={pdf.retry}
          passwordLabel={labels.passwordLabel}
          wrongPasswordLabel={labels.wrongPasswordLabel}
          openLabel={labels.openLabel}
          cancelLabel={labels.cancelLabel}
          onsubmit={(password) => pdf.answer(password)}
        />
      {:else if pdf.doc}
        {#each pdf.sizes as size, index (index)}
          <div {@attach watched(index + 1)}>
            <PdfPage
              doc={pdf.doc}
              number={index + 1}
              label={labels.pageLabel(index + 1, total)}
              {size}
              {scale}
              near={near.has(index + 1)}
              items={pdf.texts?.[index]}
              matches={pdf.matches.filter((match) => match.page === index + 1)}
              current={pdf.current?.page === index + 1 ? pdf.current : undefined}
              goToPageLabel={labels.goToPageLabel}
              onnavigate={(target) => goTo(target)}
              onerror={(error) => pdf.fail(error, onError)}
              bind:element={pageElements[index]}
            />
          </div>
        {/each}
      {/if}
    </div>
  </div>
  <p role="status" class={['pdf-status text-sm', statusHidden && 'sr-only']}>
    {#if pdf.status === 'loading'}
      {labels.loadingLabel}
    {:else if pdf.status === 'error'}
      {labels.errorLabel}
    {:else if pdf.noText}
      {labels.noTextLabel}
    {/if}
  </p>
</section>

<style>
  .pdf-scroller {
    overflow: auto;
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 16px;
  }

  .pdf-status:empty {
    display: none;
  }

  .pdf-status {
    padding: 4px 8px;
  }
</style>
