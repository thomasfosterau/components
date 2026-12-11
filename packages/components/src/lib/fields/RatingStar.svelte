<!-- @component
One star of a `Rating`, filled to its state; internal, not exported.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  /** How much of one star is filled. */
  type StarState = 'active' | 'partial' | 'inactive';

  interface Props {
    state: StarState;
    /** The filled halves' background class. */
    fill: string;
    /** The caller's glyph in place of the star. */
    item: Snippet<[{ state: StarState }]> | undefined;
  }

  let { state, fill, item }: Props = $props();

  const half = 'mask mask-star-2 h-[calc(var(--size))] w-[calc(var(--size)*0.5)]';
  const empty = 'bg-base-content/20';
</script>

<span aria-hidden="true" class="flex">
  {#if item}
    {@render item({ state })}
  {:else}
    <span class={[half, 'mask-half-1', state === 'inactive' ? empty : fill]}></span>
    <span class={[half, 'mask-half-2', state === 'active' ? fill : empty]}></span>
  {/if}
</span>
