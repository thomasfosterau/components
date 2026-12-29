<!-- @component
Marks the element a `Tour` step points at; the step's dialog floats beside it while that step is current.
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import Overlay from '../ui/Overlay.svelte';
  import { getTourContext } from './tour-context.ts';

  interface Props {
    /** The `id` of the `TourStep` shown here. */
    step: string;
    /** The element the step is about. */
    children: Snippet<[]>;
    /** Extra classes on the step's bubble. */
    class?: string | undefined;
  }

  let { step, children, class: className }: Props = $props();

  const tour = getTourContext();
  const uid = $props.id();
  let nextButton = $state<HTMLButtonElement | null>(null);
  let anchor: HTMLSpanElement | undefined = $state();

  onMount(() => tour.mount(step));

  const current = $derived(tour.current());
  const open = $derived(current?.id === step);
  const position = $derived(tour.position());
  const last = $derived(position.index === position.total);

  // The wrapper has no box of its own; the element inside it has.
  const trigger = (): HTMLElement | null =>
    anchor?.firstElementChild instanceof HTMLElement ? anchor.firstElementChild : (anchor ?? null);

  const focusNext = (): (() => void) => {
    const frame = requestAnimationFrame(() => nextButton?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  };

  const escape = (): void => {
    if (tour.stack.isTopmost(tour.id)) tour.skip();
  };
</script>

<span bind:this={anchor} class="contents">
  {@render children()}
</span>
{#if open && current !== undefined}
  <!-- A press outside leaves the tour where it is, so this isn't an `auto` popover. -->
  <Overlay
    open
    kind="manual"
    {trigger}
    onDismiss={() => {}}
    onEscape={escape}
    place={{ side: current.placement ?? 'bottom', align: 'center', offset: 8, collisionPadding: 8 }}
    role="dialog"
    aria-labelledby={`${uid}-title`}
    aria-describedby={`${uid}-message ${uid}-position`}
    data-popover-content=""
    class={['card card-border bg-base-100 z-50 w-72 p-4 shadow-md', className]}
    {@attach focusNext}
  >
    <p id={`${uid}-title`} class="font-semibold">{current.title}</p>
    <p id={`${uid}-message`} class="mt-1 text-sm">{current.message ?? ''}</p>
    <div class="mt-3 flex items-center gap-2">
      <span id={`${uid}-position`} class="text-base-content/70 text-xs">
        {tour.labels.position(position.index, position.total)}
      </span>
      <button type="button" class="btn btn-ghost btn-xs ms-auto" onclick={tour.skip}>
        {tour.labels.skip}
      </button>
      <div class="join">
        {#if position.index > 1}
          <button type="button" class="btn btn-sm join-item" onclick={tour.back}>
            {tour.labels.back}
          </button>
        {/if}
        <button
          bind:this={nextButton}
          type="button"
          class="btn btn-primary btn-sm join-item"
          onclick={tour.next}
        >
          {last ? tour.labels.done : tour.labels.next}
        </button>
      </div>
    </div>
  </Overlay>
{/if}
