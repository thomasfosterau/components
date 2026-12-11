<!-- @component
A natively scrolling container that is a named, focusable region only while it overflows, and publishes what it hides past each edge for styling.
-->
<!--
  ScrollRegion — a scroll container that keeps the browser's own scrollbars
  (thin, with a stable gutter) and adds the two things CSS can't do
  everywhere yet:

  - Keyboard access. A scrollable box with no focusable content can't be
    scrolled from the keyboard (axe `scrollable-region-focusable`). While its
    content overflows, the box is a Tab stop, `role="region"` named by
    `label`, so the reader hears what they have reached and scrolls it with
    the arrow keys. When nothing overflows it is a plain `<div>`: no extra
    Tab stop and no landmark.
  - Overflow state. `data-has-overflow-x` / `-y` and `data-overflow-x-start`,
    `-x-end`, `-y-start`, `-y-end` say which edges hide content (x edges are
    inline start and end, so they follow `dir`), and the
    `--scroll-area-overflow-x-start` (and so on) properties hold how many
    pixels are hidden past each, for an edge fade:
    `mask-image: linear-gradient(to bottom, transparent, black min(2rem, var(--scroll-area-overflow-y-start)), …)`.
    They are written straight onto the element as it scrolls and resizes,
    without a re-render.

  Give it a height (or width) to scroll within; it sets `overflow: auto`.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { scrollOverflow } from './scroll-overflow.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'role' | 'tabindex'> {
    /** The region's accessible name while it overflows ("Release notes"). */
    label: string;
    /** The scrolling content. */
    children: Snippet;
  }

  let { label, children, class: className, ...rest }: Props = $props();

  let overflowing = $state(false);
  const track = scrollOverflow((next) => {
    overflowing = next;
  });
  const reachable = $derived(
    overflowing ? { role: 'region', 'aria-label': label, tabindex: 0 } : {},
  );
</script>

<div
  {...rest}
  {...reachable}
  {@attach track}
  class={[
    'overflow-auto overscroll-contain [scrollbar-gutter:stable] [scrollbar-width:thin]',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
    className,
  ]}
>
  {@render children()}
</div>
