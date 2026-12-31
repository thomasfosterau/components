<!--
  One card of `TabOverview`: a list item that follows a sideways swipe and
  reports `onclose` when released past a third of its width. A short swipe
  springs back. The click a swipe ends in opens nothing. Touch pointers are
  captured by the item they start on, so a swipe that leaves it keeps
  reporting to it.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    /** The card's controls. */
    children: Snippet;
    /** The card was swiped away. */
    onclose: () => void;
  }

  let { children, onclose }: Props = $props();

  const SLOP = 8;
  const CLOSE_AT = 1 / 3;

  let swipe: { startX: number; dx: number; width: number } | undefined = $state();
  let swiped = false;

  function onpointerdown(event: PointerEvent): void {
    if (event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) return;
    swiped = false;
    swipe = { startX: event.clientX, dx: 0, width: event.currentTarget.offsetWidth };
  }

  function onpointermove(event: PointerEvent): void {
    if (swipe === undefined) return;
    const dx = event.clientX - swipe.startX;
    if (Math.abs(dx) > SLOP) swiped = true;
    if (swiped) swipe = { ...swipe, dx };
  }

  function onpointerup(): void {
    if (swipe === undefined) return;
    const { dx, width } = swipe;
    swipe = undefined;
    if (swiped && Math.abs(dx) > width * CLOSE_AT) onclose();
  }

  function onclickcapture(event: MouseEvent): void {
    if (!swiped) return;
    swiped = false;
    event.stopPropagation();
    event.preventDefault();
  }
</script>

<!-- The listeners only track a swipe: the card's own buttons open and close it from the keyboard. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<li
  class="relative touch-pan-y"
  style:transform={swipe === undefined || swipe.dx === 0 ? undefined : `translateX(${swipe.dx}px)`}
  style:opacity={
    swipe === undefined ? undefined : Math.max(1 - Math.abs(swipe.dx) / swipe.width, 0.2)
  }
  {onpointerdown}
  {onpointermove}
  {onpointerup}
  onpointercancel={() => (swipe = undefined)}
  {onclickcapture}
>
  {@render children()}
</li>
