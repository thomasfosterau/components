<!-- @component
Marks the element a `Tour` step points at; the step's dialog floats beside it while that step is current.
-->
<script lang="ts">
  import { Popover } from 'bits-ui';
  import { onMount, type Snippet } from 'svelte';
  import { getTourContext } from './tour-context.ts';
  import type { TipPlacement } from './types.ts';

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

  onMount(() => tour.mount(step));

  const current = $derived(tour.current());
  const open = $derived(current?.id === step);
  const position = $derived(tour.position());
  const last = $derived(position.index === position.total);

  const placementSide: Record<TipPlacement, 'top' | 'right' | 'bottom' | 'left'> = {
    top: 'top',
    bottom: 'bottom',
    left: 'left',
    right: 'right',
  };

  function focusNext(event: Event): void {
    event.preventDefault();
    nextButton?.focus();
  }

  function escape(event: KeyboardEvent): void {
    event.preventDefault();
    if (tour.stack.isTopmost(tour.id)) tour.skip();
  }
</script>

<Popover.Root {open}>
  <Popover.Trigger>
    {#snippet child({ props })}
      <span {...props} onclick={undefined} onkeydown={undefined} class="contents">
        {@render children()}
      </span>
    {/snippet}
  </Popover.Trigger>
  {#if open && current !== undefined}
    <Popover.Portal>
      <Popover.Content
        side={placementSide[current.placement ?? 'bottom']}
        sideOffset={8}
        trapFocus={false}
        role="dialog"
        aria-labelledby={`${uid}-title`}
        aria-describedby={`${uid}-message ${uid}-position`}
        onOpenAutoFocus={focusNext}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onEscapeKeydown={escape}
        onInteractOutside={(event) => event.preventDefault()}
        class={['card card-border bg-base-100 z-50 w-72 p-4 shadow-md', className]}
      >
        <p id={`${uid}-title`} class="font-semibold">{current.title}</p>
        <p id={`${uid}-message`} class="mt-1 text-sm">{current.message ?? ''}</p>
        <div class="mt-3 flex items-center gap-2">
          <span id={`${uid}-position`} class="text-base-content/70 text-xs">
            {tour.labels.position(position.index, position.total)}
          </span>
          <button type="button" class="btn btn-ghost btn-xs ms-auto" onclick={tour.skip}>{tour.labels.skip}</button>
          <div class="join">
            {#if position.index > 1}
              <button type="button" class="btn btn-sm join-item" onclick={tour.back}>{tour.labels.back}</button>
            {/if}
            <button bind:this={nextButton} type="button" class="btn btn-primary btn-sm join-item" onclick={tour.next}>
              {last ? tour.labels.done : tour.labels.next}
            </button>
          </div>
        </div>
      </Popover.Content>
    </Popover.Portal>
  {/if}
</Popover.Root>
