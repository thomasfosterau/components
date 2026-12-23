<!-- @component
Supplementary text on hover and on keyboard focus, on bits-ui’s `Tooltip`.
-->
<!--
  Tooltip — supplementary text on hover and on keyboard focus, on bits-ui's
  `Tooltip`.

  Works without a provider: bits-ui's `Tooltip.Root` needs a
  `Tooltip.Provider` ancestor, so a lone tooltip mounts its own and
  `<Tooltip text="…">{trigger}</Tooltip>` is the whole API. Inside a
  `TooltipProvider` (and so inside every `Toolbar`) it shares that one
  instead, so neighbours open without the delay once one has shown, and one
  shows at a time.

  Activating the trigger, Escape and a press outside close it (bits-ui's
  defaults, pinned by tests).

  ARIA contract: bits-ui wires `aria-describedby` from the trigger to the
  content — DESCRIBED, not labelled, because a tooltip supplements a name it
  must never be the only source of. An icon-only control still needs its own
  accessible name (`VisuallyHidden`, or `aria-label`); a tooltip is not it,
  since a tooltip is unreachable to touch users entirely. The Kit leaves the
  description off unless asked (`describesTrigger`); ours keeps it on, since
  a tooltip's text is almost always worth hearing, and a caller who repeats
  the name in it should shorten the text rather than hide it.

  The trigger renders through bits-ui's `child` snippet, so the caller's own
  element keeps its semantics instead of being wrapped in another button.
-->
<script lang="ts">
  import { Tooltip } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import { insideTooltipProvider } from './tooltip-context.ts';

  interface Props {
    /** The tooltip's text. Ignored when `content` is given. */
    text?: string | undefined;
    /** Richer tooltip content, in place of `text`. */
    content?: Snippet<[]> | undefined;
    /**
     * Preferred side of the trigger; flipped on collision.
     * @defaultValue `'top'`
     */
    side?: 'top' | 'right' | 'bottom' | 'left' | undefined;
    /**
     * Distance in pixels from the trigger.
     * @defaultValue `6`
     */
    sideOffset?: number | undefined;
    /** Milliseconds of hover before it opens: 400 alone, else its `TooltipProvider`'s. */
    openDelay?: number | undefined;
    /** Whether the tooltip is open. Bindable. */
    open?: boolean | undefined;
    /** Extra classes on the content bubble. */
    class?: string | undefined;
    /** The trigger — the caller's own element, spreading `props` onto it. */
    children: Snippet<[{ props: Record<string, unknown> }]>;
  }

  let {
    text,
    content,
    side = 'top',
    sideOffset = 6,
    openDelay,
    open = $bindable(false),
    class: className,
    children,
  }: Props = $props();

  const shared = insideTooltipProvider();
</script>

{#snippet tooltip()}
  <Tooltip.Root bind:open {...openDelay === undefined ? {} : { delayDuration: openDelay }}>
    <Tooltip.Trigger>
      {#snippet child({ props })}
        {@render children({ props })}
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Content
        {side}
        {sideOffset}
        class={[
          'bg-neutral text-neutral-content rounded-box z-50 max-w-xs px-3 py-1.5 text-sm shadow-md forced-colors:border',
          className,
        ]}
      >
        {#if content}
          {@render content()}
        {:else if text !== undefined}
          {text}
        {/if}
      </Tooltip.Content>
    </Tooltip.Portal>
  </Tooltip.Root>
{/snippet}

{#if shared}
  {@render tooltip()}
{:else}
  <Tooltip.Provider delayDuration={openDelay ?? 400}>
    {@render tooltip()}
  </Tooltip.Provider>
{/if}
