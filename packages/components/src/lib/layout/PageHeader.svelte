<!-- @component
The block at the top of a page: its heading, supporting facts and actions.
-->
<!--
  PageHeader — the block at the top of a page: what the page is about, and
  what you can do to it.

  `title` takes a string OR a snippet because a page title is sometimes
  marked up — a species name in italics, a title with a `<Badge>` after it —
  and an app should not have to choose between the component and its own
  typography.

  ARIA contract: `title` is a real heading, at `headingLevel` (an `<h1>` by
  default, because this is the page's heading and a page has one). The level
  is a prop and not a consequence of the type scale: the outline is document
  structure, the scale is decoration, and `class` moves the second without
  touching the first. `actions` is a `role="group"` named by `actionsLabel`,
  so the cluster announces itself as one thing ("Page actions, group") rather
  than as loose buttons floating beside a heading. `icon` is decorative and
  hidden — it repeats what the title already says.

  The `<header>` element is a `banner` landmark only when it is NOT inside
  `<main>`, `<article>`, `<aside>`, `<nav>` or `<section>`. A page header is
  inside `Main`, so it is not a banner, which is correct: the banner is the
  site chrome (`Navbar`), of which there is one per page.

  `scrollBehavior="collapse"`: as the large title scrolls up under the top
  of the viewport (below a stuck `Navbar`, through `--navbar-offset`), a
  compact bar with the title fades in. That bar is fixed, so nothing below
  moves, and it is a visual duplicate (`aria-hidden`): the heading stays the
  one heading, in the tree at every scroll position. Under reduced motion
  the bar switches at halfway rather than fading. Where the browser has
  scroll-driven animations, a CSS view timeline on the heading drives the
  fade off the main thread; elsewhere a scroll handler does.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { HeadingLevel } from '../ui/tones.ts';
  import {
    barFrame,
    collapseProgress,
    reducedMotion,
    scrollTimelines,
    watchScroll,
    type PageHeaderScrollBehavior,
  } from './scroll-behavior.ts';

  // `children` is dropped from the native attributes as well as `title`: the
  // DOM typings declare it required, and here it is one of the optional
  // regions.
  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
    /** The page's heading — its own text, or a snippet for richer markup. */
    title: string | Snippet<[]>;
    /** Supporting line under the heading. */
    subtitle?: string | undefined;
    /**
     * The heading level, so the page outline stays intact.
     * @defaultValue `1`
     */
    headingLevel?: HeadingLevel | undefined;
    /**
     * Accessible name of the `actions` group.
     * @defaultValue `'Page actions'`
     */
    actionsLabel?: string | undefined;
    /** Rendered above the heading — breadcrumbs, an eyebrow label, a badge. */
    eyebrow?: Snippet<[]> | undefined;
    /** A leading avatar or emblem, in a round frame. Decorative. */
    icon?: Snippet<[]> | undefined;
    /** Small facts under the heading — dates, counts, status. */
    meta?: Snippet<[]> | undefined;
    /** Buttons and links, aligned to the end of the heading row. */
    actions?: Snippet<[]> | undefined;
    /** Free content under the whole header block — a tab strip, a filter row. */
    children?: Snippet<[]> | undefined;
    /**
     * `'collapse'` shows a compact bar with the title once the large title
     * scrolls away.
     * @defaultValue `'static'`
     */
    scrollBehavior?: PageHeaderScrollBehavior | undefined;
    /**
     * The compact bar's text.
     * @defaultValue `title`, when it is a string
     */
    collapsedTitle?: string | undefined;
    /** The element that scrolls, when it is not the window. */
    scrollContainer?: HTMLElement | undefined;
  }

  let {
    title,
    subtitle,
    headingLevel = 1,
    actionsLabel = 'Page actions',
    eyebrow,
    icon,
    meta,
    actions,
    children,
    scrollBehavior = 'static',
    collapsedTitle,
    scrollContainer,
    class: className,
    ...rest
  }: Props = $props();

  const compactTitle = $derived(collapsedTitle ?? (typeof title === 'string' ? title : undefined));
  const collapses = $derived(scrollBehavior === 'collapse' && compactTitle !== undefined);

  let heading: HTMLElement | undefined = $state();
  let progress = $state(0);
  /** Where the compact bar sits: across the top of the scroller, below `--navbar-offset`. */
  let frame = $state({ top: 0, left: 0, width: 0, offset: 0 });
  /** Whether a CSS view timeline drives the fade, leaving `progress` unused. */
  let timeline = false;

  const measure = (): void => {
    const bar = barFrame(scrollContainer);
    frame = bar;
    if (timeline || heading === undefined) return;
    const large = heading.getBoundingClientRect();
    progress = collapseProgress(large.top, large.height, bar.top + bar.offset, reducedMotion());
  };

  $effect(() => {
    if (!collapses) return;
    timeline = scrollTimelines();
    if (!timeline) return watchScroll(scrollContainer, measure);
    measure();
  });

  // The page title's scale is the page's, not the outline's — an `<h2>` used
  // as a page heading (a panel, a dialog body) still reads as the title.
  const titleClasses = 'text-3xl font-semibold tracking-tight text-balance sm:text-4xl';
</script>

<svelte:window onresize={collapses ? measure : undefined} />

<header {...rest} class={['space-y-3', collapses && 'page-title-scope', className]}>
  {#if collapses}
    <div
      aria-hidden="true"
      data-collapsed-title
      class="page-title-bar bg-base-100/95 border-base-300 pointer-events-none z-30 truncate border-b px-4 py-2 text-center font-semibold backdrop-blur transition-opacity duration-150 motion-reduce:transition-none"
      style:position="fixed"
      style:top="calc({frame.top}px + var(--navbar-offset, 0px))"
      style:left="{frame.left}px"
      style:width="{frame.width}px"
      style:opacity={progress}
      style:visibility={progress === 0 ? 'hidden' : 'visible'}
    >
      {compactTitle}
    </div>
  {/if}
  {#if eyebrow}
    <div class="text-base-content/70 text-sm">{@render eyebrow()}</div>
  {/if}

  <!-- Actions sit beside the title at every width, and wrap below it only when
       the title would get less than 12rem. -->
  <div class="flex flex-wrap items-end justify-between gap-4">
    <div class="flex min-w-0 flex-[1_1_12rem] items-start gap-x-5">
      {#if icon}
        <div class="avatar shrink-0" aria-hidden="true">
          <div class="bg-base-200 size-16 rounded-full">{@render icon()}</div>
        </div>
      {/if}
      <div class="min-w-0 flex-1 space-y-1">
        <svelte:element
          this={`h${headingLevel}`}
          bind:this={heading}
          class={[titleClasses, collapses && 'page-title-heading']}
        >
          {#if typeof title === 'string'}
            {title}
          {:else}
            {@render title()}
          {/if}
        </svelte:element>
        {#if subtitle !== undefined}
          <p class="text-base-content/70 text-lg leading-7">{subtitle}</p>
        {/if}
        {#if meta}
          <div
            class="text-base-content/70 flex flex-col gap-2 pt-1 text-sm leading-6 sm:flex-row sm:flex-wrap sm:gap-x-6"
          >
            {@render meta()}
          </div>
        {/if}
      </div>
    </div>

    {#if actions}
      <div role="group" aria-label={actionsLabel} class="flex shrink-0 flex-wrap gap-2">
        {@render actions()}
      </div>
    {/if}
  </div>

  {#if children}
    <div>{@render children()}</div>
  {/if}
</header>

<style>
  /* The fade runs on a view timeline: 0 as the heading's top reaches the line
     under any stuck Navbar, 1 once its bottom has passed it. The inline
     opacity and visibility, left at 0, are what the animation overrides. */
  @supports (animation-timeline: view()) and (timeline-scope: --a) {
    .page-title-scope {
      timeline-scope: --page-title;
    }

    .page-title-heading {
      view-timeline: --page-title block;
      view-timeline-inset: var(--navbar-offset, 0px) 0px;
    }

    .page-title-bar {
      animation: page-title-in linear both;
      animation-timeline: --page-title;
      animation-range: exit 0% exit 100%;
    }

    @media (prefers-reduced-motion: reduce) {
      .page-title-bar {
        animation-timing-function: steps(2, jump-none);
      }
    }
  }

  @keyframes page-title-in {
    from {
      opacity: 0;
      visibility: hidden;
    }

    to {
      opacity: 1;
      visibility: visible;
    }
  }
</style>
