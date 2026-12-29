<!-- @component
A `Tip` anchored beside the trigger it is about, which renders inside it.
-->
<!--
  PopoverTip — a `Tip` anchored to the thing it is talking about: the
  caller's own trigger renders inside, and the bubble floats beside it.

  The bubble is a native `popover="manual"`: several tips can be up at once,
  which `auto` popovers can't be.

  ARIA contract: the caller's trigger keeps its native semantics; no toggle
  attributes or handlers reach it. The bubble holds a `Tip`, so it keeps
  `Tip`'s `role="status"` with `aria-live="polite"` and the dismiss button
  named by `dismissLabel`.

  `open` is NOT bound: it is a pure function of the tip's own state
  (`available` and not yet dismissed/completed), read back from the store. A
  tip shows because the store's rules say it may, never because the reader
  clicked the trigger.

  Escape is left to `Tip`, which asks the shared `TipStack` whether it is the
  one to close. A press outside is a dismissal too, fed back into the store,
  so the store and the floating layer never disagree about whether the tip is
  showing.

  The bubble stays in the DOM, hidden, while closed: `Tip` decides on mount
  whether it may show, and that decision is what opens it.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { focusScope } from '../ui/focus-scope.ts';
  import Overlay from '../ui/Overlay.svelte';
  import Tip from './Tip.svelte';
  import { soloTipStack, type TipStack } from './tip-stack.ts';
  import type { TipStore } from './tip-store.svelte.ts';
  import type { TipConfig, TipPlacement } from './types.ts';

  interface Props {
    /** The tip’s id, copy and actions. */
    config: TipConfig;
    /** The store that decides whether this shows and remembers that it did. */
    store: TipStore;
    /**
     * Shared with the page’s other tips so Escape closes only the top one.
     * @defaultValue `soloTipStack` (shares Escape with no other tip)
     */
    stack?: TipStack | undefined;
    /**
     * Which side of the trigger the bubble sits on.
     * @defaultValue `'top'`
     */
    placement?: TipPlacement | undefined;
    /** The trigger — a button, a field, whatever the tip is about. */
    children: Snippet<[]>;
    /**
     * Accessible name of the tip's dismiss button.
     * @defaultValue `'Dismiss'`
     */
    dismissLabel?: string | undefined;
    /** Extra classes, merged last. */
    class?: string | undefined;
  }

  let {
    config,
    store,
    stack = soloTipStack,
    placement = 'top',
    children,
    dismissLabel = 'Dismiss',
    class: className,
  }: Props = $props();

  /** True exactly when `Tip` would render itself, read back from the store. */
  const open = $derived(store.getState(config.id).status === 'available');
  let wrapper: HTMLSpanElement | undefined = $state();
  // The wrapper has no box of its own; the caller's element inside it has.
  const trigger = (): HTMLElement | null =>
    wrapper?.firstElementChild instanceof HTMLElement
      ? wrapper.firstElementChild
      : (wrapper ?? null);

  const scope = focusScope({ trigger, entersOnOpen: () => true, traps: () => true });
</script>

<span bind:this={wrapper} class="contents">
  {@render children()}
</span>
<Overlay
  {open}
  kind="manual"
  {trigger}
  onDismiss={() => store.dismiss(config.id)}
  onEscape={() => {}}
  place={{ side: placement, align: 'center', offset: 8, collisionPadding: 8 }}
  keep
  tabindex={-1}
  data-popover-content=""
  class={['z-50 w-64 outline-hidden', className]}
  {@attach open && scope}
>
  <Tip {config} {store} {stack} {dismissLabel} />
</Overlay>
