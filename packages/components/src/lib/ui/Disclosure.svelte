<!-- @component
A native `<details>` wearing daisyUI’s `collapse`.
-->
<!--
  Disclosure — a native `<details>` wearing daisyUI's `collapse`.

  Hand-rolled disclosure is one of the most commonly broken widgets on the
  web, and it does not need to be built: `<details>`/`<summary>` already give
  a focusable trigger, the expanded/collapsed state, keyboard activation and
  — on a modern browser — find-in-page inside the collapsed content, which no
  JavaScript implementation matches. So this is NOT on bits-ui: there is
  nothing for a primitive to add.

  ARIA contract: the platform's. `<summary>` is the button, `open` is the
  state, and no `aria-expanded` is written by hand (the browser maps it, and
  a second copy can only be wrong). `open` is bindable, so a caller can drive
  the state, and the four apps' "open this section because its form failed"
  case is a one-line binding.

  Exclusive groups are native too: give several `Disclosure`s the same
  `name` (spread onto `<details>`) and the browser keeps at most one open.
  What a `Disclosure` cannot carry is a heading, because `<summary>`'s
  children are presentational, so a heading inside it drops out of the
  heading tree. For a stack of headed sections, or a bindable "which one is
  open", use `Accordion`.

  Decision: stay on `<details>`, with no bits-ui `Collapsible` beside it.
  What a button-and-panel collapsible adds, and how `<details>` stands:
  - Animation: daisyUI's `collapse` transitions `::details-content`
    (Baseline) under `prefers-reduced-motion: no-preference`. Animating to
    `auto` needs `interpolate-size`, so other browsers open without it.
  - Find in page opens the panel, and `bind:open` follows (the `toggle`
    event), but the caller isn't told that find in page was the reason.
  - A panel that is open only above a breakpoint sets `open` from script,
    as `TableOfContents`' `collapseBelow` does.
  - The trigger is always the `<summary>`. A heading's own button is
    `Accordion`'s job.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLDetailsAttributes } from 'svelte/elements';
  import { collapseVariant, type DisclosureVariant } from './tones.ts';

  interface Props extends Omit<HTMLDetailsAttributes, 'title' | 'open'> {
    /** Whether the section is expanded. Bindable. */
    open?: boolean | undefined;
    /** The summary — its own text, or a snippet for richer markup. */
    title: string | Snippet<[]>;
    /**
     * The expand indicator: an arrow, a plus, or none.
     * @defaultValue `'arrow'`
     */
    variant?: DisclosureVariant | undefined;
    /** Extra classes on the `collapse-content` wrapper. */
    contentClass?: string | undefined;
    /** The content revealed when open. */
    children: Snippet<[]>;
  }

  let {
    open = $bindable(false),
    title,
    variant = 'arrow',
    contentClass,
    children,
    class: className,
    ...rest
  }: Props = $props();
</script>

<details
  {...rest}
  bind:open
  class={['collapse border-base-300 bg-base-100 border', collapseVariant[variant], className]}
>
  <summary class="collapse-title font-medium">
    {#if typeof title === 'string'}
      {title}
    {:else}
      {@render title()}
    {/if}
  </summary>
  <div class={['collapse-content', contentClass]}>
    {@render children()}
  </div>
</details>
