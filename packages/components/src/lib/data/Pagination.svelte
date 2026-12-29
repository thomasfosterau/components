<!-- @component
Offset-based page navigation: numbered links with gaps or a bare Previous/Next pair, as links (`href`) or callbacks (`onPage`).
-->
<!--
  Pagination — one component for the five pagers the four apps had grown:
  numbered page links with gaps, a bare Previous/Next pair, the link form and
  the callback form.

  Two axes, and that is the whole design. `variant` chooses how much is
  drawn — `window` renders first / last / the current page's neighbours,
  `prevNext` renders the two arms and nothing else, which is what a listing
  that only knows "there is more" can honestly offer. `href` versus `onPage`
  chooses what the controls ARE: given `href` they are real links, which keeps
  Ctrl-click, middle-click and "copy link address" and works with no
  JavaScript at all; given `onPage` they are buttons, for a pager over state
  the URL does not carry. `href` wins when both are passed.

  ARIA contract: a `<nav>` named by `label`, holding a list of controls. The
  arms carry `rel="prev"` / `rel="next"`. An unavailable arm is an
  `aria-disabled` `<span>` — never a link to nowhere, and never removed, since
  a pager whose Previous disappears on page one slides Next under the reader's
  cursor. The current page is a `<span>` with `aria-current="page"` rather
  than a link to where you already are; every numbered control is named
  "Page 8" through `pageLabel`, because a bare digit is not an accessible
  name; and the gap marker is `aria-hidden`, because "…" is not information.

  In `window` mode a single page renders nothing at all — there is nothing to
  navigate — unless `showRange` asked for the range line, which is a fact
  about the result and still true. In `prevNext` mode both arms stay, disabled:
  that variant is drawn by a caller that wants its control bar to hold place.

  Three opt-outs for a pager that already looks different in an app, so
  adopting this is a substitution: `chevrons={false}` draws the arms as text
  alone; `unavailableArms="omit"` leaves an unavailable arm out instead of
  disabling it (the caller accepts the cursor-slide above); and `total` may
  be omitted for a listing that only knows whether there is more — it then
  draws as `prevNext`, Next follows `hasMore`, and the range and status lines,
  which need a total, are not drawn.
-->
<script lang="ts">
  import { ChevronLeft, ChevronRight } from '@lucide/svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { getComponentsContext } from '../context.svelte.ts';
  import { resolveSafeHref } from '../links/safe-href.ts';
  import { buttonSize, type Size } from '../ui/tones.ts';
  import { pageWindow } from './pagination.ts';
  import { numberFormat } from '../formatting/intl-cache.ts';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
    /** The offset the current page was rendered with. */
    offset: number;
    /** The page size the current page was rendered with. */
    limit: number;
    /**
     * The unpaged total across every page. Omit it for a listing that only
     * knows whether there is more (then pass `hasMore`): the pager draws as
     * `prevNext`, without the range or status line.
     */
    total?: number | undefined;
    /** Whether a next page exists, when `total` is omitted. */
    hasMore?: boolean | undefined;
    /**
     * Draw a chevron beside the Previous and Next text.
     * @defaultValue `true`
     */
    chevrons?: boolean | undefined;
    /**
     * An arm with nowhere to go: an `aria-disabled` placeholder that holds its
     * place, or left out.
     * @defaultValue `'disabled'`
     */
    unavailableArms?: 'disabled' | 'omit' | undefined;
    /**
     * `window` renders numbered page links with gaps; `prevNext` a bare Previous/Next pair.
     * @defaultValue `'window'`
     */
    variant?: 'window' | 'prevNext' | undefined;
    /**
     * Build the link for a target offset. Preserving the page's own query
     * parameters is the caller's job — `pageHref` does it for a JSON:API
     * URL — and the result is resolved through the components context.
     */
    href?: ((offset: number) => string) | undefined;
    /** Page without navigating. Ignored when `href` is given. */
    onPage?: ((offset: number) => void) | undefined;
    /**
     * Pages rendered either side of the current one.
     * @defaultValue `1`
     */
    siblings?: number | undefined;
    /**
     * The navigation landmark's accessible name.
     * @defaultValue `'Pagination'`
     */
    label?: string | undefined;
    /**
     * Text of the previous-page control.
     * @defaultValue `'Previous'`
     */
    previousLabel?: string | undefined;
    /**
     * Text of the next-page control.
     * @defaultValue `'Next'`
     */
    nextLabel?: string | undefined;
    /**
     * How a numbered control is named — its digit alone is not a name.
     * @defaultValue `"Page <page>"`
     */
    pageLabel?: ((page: number) => string) | undefined;
    /**
     * How a page number is written on its control — the visible digits only;
     * `pageLabel` is the accessible name. Page numbers are identifiers, so they
     * are bare by default; pass e.g. `(page) => new Intl.NumberFormat('en-AU').format(page)`
     * to group them ("1,000").
     * @defaultValue `String(page)`
     */
    formatPage?: ((page: number) => string) | undefined;
    /**
     * daisyUI size step.
     * @defaultValue `'sm'`
     */
    size?: Size | undefined;
    /** Print the range line ("Showing 41–60 of 151"). */
    showRange?: boolean | undefined;
    /**
     * The range line when `showRange`.
     * @defaultValue `"Showing <start>–<end> of <total>"`
     */
    rangeLabel?: ((start: number, end: number, total: number) => string) | undefined;
    /** Text between the two arms in `prevNext` mode ("Page 2 of 8"). */
    statusLabel?: ((page: number, pages: number) => string) | undefined;
    /**
     * Locale(s) for `Intl` formatting.
     * @defaultValue the components context's `locale()`
     */
    locales?: string | readonly string[] | undefined;
  }

  let {
    offset,
    limit,
    total,
    hasMore = false,
    chevrons = true,
    unavailableArms = 'disabled',
    variant: requestedVariant = 'window',
    href,
    onPage,
    siblings = 1,
    label = 'Pagination',
    previousLabel = 'Previous',
    nextLabel = 'Next',
    pageLabel = (page) => `Page ${page}`,
    formatPage = (page) => String(page),
    size = 'sm',
    showRange = false,
    rangeLabel,
    statusLabel,
    locales = getComponentsContext().locale(),
    class: className,
    ...rest
  }: Props = $props();

  const context = getComponentsContext();

  // Without a total, a stand-in that puts exactly one more page after the
  // current one when there is more, and none when there is not: the arms are
  // then right, and nothing that would print the stand-in is drawn.
  const knownTotal = $derived(
    total ?? Math.max(0, Math.floor(offset)) + (hasMore ? Math.max(1, Math.floor(limit)) + 1 : 1),
  );
  const variant = $derived(total === undefined ? 'prevNext' : requestedVariant);
  const view = $derived(pageWindow({ offset, limit }, knownTotal, siblings));

  // Counts are quantities and get grouped; the page NUMBERS below are
  // identifiers and stay bare unless `formatPage` says otherwise.
  const counts = $derived(numberFormat(locales));
  const rangeText = $derived(
    rangeLabel === undefined
      ? `Showing ${counts.format(view.from)}–${counts.format(view.to)} of ${counts.format(knownTotal)}`
      : rangeLabel(view.from, view.to, knownTotal),
  );

  /** A target offset's href, resolved through the context. */
  const linkTo = (target: number): string | undefined =>
    href === undefined
      ? undefined
      : resolveSafeHref(href(target), false, (path) => context.href(path));

  const itemClass = $derived(['btn join-item', buttonSize[size]]);
  const inertClass = $derived(['btn btn-disabled join-item', buttonSize[size]]);
</script>

{#snippet armBody(text: string, leading: boolean)}
  {#if chevrons && leading}<ChevronLeft class="size-4" aria-hidden="true" />{/if}
  <span>{text}</span>
  {#if chevrons && !leading}<ChevronRight class="size-4" aria-hidden="true" />{/if}
{/snippet}

{#snippet arm(target: number | undefined, text: string, rel: 'prev' | 'next', leading: boolean)}
  {#if target !== undefined || unavailableArms === 'disabled'}
    <li>
      {#if target === undefined}
        <span class={inertClass} aria-disabled="true">{@render armBody(text, leading)}</span>
      {:else if href !== undefined}
        <a href={linkTo(target)} {rel} class={itemClass}>{@render armBody(text, leading)}</a>
      {:else}
        <button
          type="button"
          class={itemClass}
          onclick={() => {
            onPage?.(target);
          }}
        >
          {@render armBody(text, leading)}
        </button>
      {/if}
    </li>
  {/if}
{/snippet}

{#if variant === 'prevNext' || view.pageCount > 1}
  <nav
    {...rest}
    aria-label={label}
    class={['flex flex-col items-center gap-2 sm:flex-row sm:justify-between', className]}
  >
    {#if showRange && total !== undefined}
      <p class="text-base-content/70 text-sm tabular-nums">{rangeText}</p>
    {/if}
    <ul class="join">
      {@render arm(view.previous, previousLabel, 'prev', true)}
      {#if variant === 'prevNext'}
        {#if statusLabel !== undefined && total !== undefined}
          <li>
            <span class={['btn btn-ghost join-item pointer-events-none', buttonSize[size]]}>
              {statusLabel(view.page, view.pageCount)}
            </span>
          </li>
        {/if}
      {:else}
        {#each view.items as item (item.kind === 'page' ? item.page : `gap-${item.after}`)}
          <li>
            {#if item.kind === 'gap'}
              <span class={inertClass} aria-hidden="true">…</span>
            {:else if item.current}
              <span
                class={[
                  'btn btn-primary join-item forced-colors:border-2 forced-colors:border-[Highlight]',
                  buttonSize[size],
                ]}
                aria-current="page"
              >
                <span class="sr-only">{pageLabel(item.page)}</span>
                <span aria-hidden="true">{formatPage(item.page)}</span>
              </span>
            {:else if href !== undefined}
              <a href={linkTo(item.offset)} class={itemClass} aria-label={pageLabel(item.page)}>
                <span aria-hidden="true">{formatPage(item.page)}</span>
              </a>
            {:else}
              <button
                type="button"
                class={itemClass}
                aria-label={pageLabel(item.page)}
                onclick={() => {
                  onPage?.(item.offset);
                }}
              >
                <span aria-hidden="true">{formatPage(item.page)}</span>
              </button>
            {/if}
          </li>
        {/each}
      {/if}
      {@render arm(view.next, nextLabel, 'next', false)}
    </ul>
  </nav>
{:else if showRange && total !== undefined}
  <!-- One page, so there is nothing to navigate — but the range line is a
       fact about the result, not about the pager, and stays. A <nav> around
       it alone would be a landmark with no controls in it. -->
  <p {...rest} class={['text-base-content/70 text-sm tabular-nums', className]}>{rangeText}</p>
{/if}
