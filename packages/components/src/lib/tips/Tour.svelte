<!-- @component
A guided sequence of anchored steps (Next, Back, Skip, "Step 2 of 4"), remembered as one tip in a `TipStore`.
-->
<!--
  Tour — first-run onboarding of a dense surface: "This is your garden
  list", then "Add a plant here", then "Your beds are on the plan".

  No parallel system: the tour is one `TipConfig` in the existing
  `TipStore`, so its `rules`, `frequency` and `maxDisplayCount` decide
  whether it starts, finishing it `complete`s that tip and skipping it
  `dismiss`es it (both terminal, as for any tip), and `resetAll()` is the
  "show me the tour again" button. The current step is in memory only: a
  tour shown again starts from step 1.

  Steps are anchored declaratively: wrap each target in a
  `<TourAnchor step="add-plant">` anywhere inside the `Tour`. A step whose
  anchor isn't mounted is skipped, and the position counts only mounted
  ones, so a step for a panel the reader hasn't opened never strands the
  tour. There is no CSS-selector lookup to break on re-render.

  ARIA and keyboard contract: each step is a non-modal `role="dialog"` on
  native `popover`, named by its title and described by its message and
  its position ("Step 2 of 4"). The position is part of the description,
  not a live region: moving focus into the step already announces it.
  Focus moves to the step's Next (or Done) button as it opens; the page
  stays usable, so there is no focus trap and no overlay. Escape skips the
  tour, arbitrated by the `TipStack` like any tip; an outside click does
  not. When the tour ends, focus returns to where it was when it started.
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import { soloTipStack, type TipStack } from './tip-stack.ts';
  import type { TipStore } from './tip-store.svelte.ts';
  import { setTourContext, type TourStep } from './tour-context.ts';
  import type { TipConfig } from './types.ts';

  interface Props {
    /** The tour as one tip: its id, rules and frequency decide whether it starts. */
    config: TipConfig;
    /** The store that decides whether the tour runs and remembers how it ended. */
    store: TipStore;
    /**
     * Shared with the page's tips so Escape closes only the topmost.
     * @defaultValue `soloTipStack`
     */
    stack?: TipStack | undefined;
    /** The steps, in order; each shows beside the `TourAnchor` with its `id`. */
    steps: readonly TourStep[];
    /**
     * The current step's index in `steps`. Bindable.
     * @defaultValue `0`
     */
    step?: number | undefined;
    /**
     * The Next button's text.
     * @defaultValue `'Next'`
     */
    nextLabel?: string | undefined;
    /**
     * The Back button's text.
     * @defaultValue `'Back'`
     */
    backLabel?: string | undefined;
    /**
     * The last step's finish button.
     * @defaultValue `'Done'`
     */
    doneLabel?: string | undefined;
    /**
     * The skip button's text.
     * @defaultValue `'Skip tour'`
     */
    skipLabel?: string | undefined;
    /**
     * The position text, part of each step's description.
     * @defaultValue `(n, total) => \`Step ${n} of ${total}\``
     */
    positionLabel?: ((step: number, total: number) => string) | undefined;
    /** Called once when the tour finishes or is skipped. */
    onEnd?: ((reason: 'completed' | 'dismissed') => void) | undefined;
    /** The page the tour walks through, holding its `TourAnchor`s. */
    children: Snippet<[]>;
  }

  let {
    config,
    store,
    stack = soloTipStack,
    steps,
    step = $bindable(0),
    nextLabel = 'Next',
    backLabel = 'Back',
    doneLabel = 'Done',
    skipLabel = 'Skip tour',
    positionLabel = (n: number, total: number) => `Step ${n} of ${total}`,
    onEnd,
    children,
  }: Props = $props();

  let running = $state(false);
  const mounted = new SvelteSet<string>();
  let returnFocus: HTMLElement | null = null;

  /** Indexes into `steps` of the steps whose anchors are mounted. */
  const live = $derived(steps.flatMap((entry, index) => (mounted.has(entry.id) ? [index] : [])));

  onMount(() => {
    if (!store.shouldDisplay(config.id)) return;
    store.markShown(config.id);
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    running = true;
    stack.push(config.id);
    return () => stack.pop(config.id);
  });

  /** The nearest live step from `from` in `direction`, or `undefined` past either end. */
  function nearest(from: number, direction: 1 | -1): number | undefined {
    return direction === 1
      ? live.find((index) => index >= from)
      : live.findLast((index) => index <= from);
  }

  function end(reason: 'completed' | 'dismissed'): void {
    running = false;
    stack.pop(config.id);
    if (reason === 'completed') store.complete(config.id);
    else store.dismiss(config.id);
    onEnd?.(reason);
    returnFocus?.focus();
  }

  setTourContext({
    get id() {
      return config.id;
    },
    get stack() {
      return stack;
    },
    get labels() {
      return {
        next: nextLabel,
        back: backLabel,
        done: doneLabel,
        skip: skipLabel,
        position: positionLabel,
      };
    },
    current: () => {
      if (!running) return undefined;
      const index = nearest(step, 1);
      return index === undefined ? undefined : steps[index];
    },
    position: () => {
      const index = nearest(step, 1);
      return { index: index === undefined ? 0 : live.indexOf(index) + 1, total: live.length };
    },
    mount: (id) => {
      mounted.add(id);
      return () => mounted.delete(id);
    },
    next: () => {
      const following = nearest((nearest(step, 1) ?? step) + 1, 1);
      if (following === undefined) end('completed');
      else step = following;
    },
    back: () => {
      const previous = nearest((nearest(step, 1) ?? step) - 1, -1);
      if (previous !== undefined) step = previous;
    },
    skip: () => end('dismissed'),
  });
</script>

{@render children()}
