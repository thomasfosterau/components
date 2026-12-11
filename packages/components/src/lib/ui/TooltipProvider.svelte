<!-- @component
Shares one tooltip state among the `Tooltip`s inside it: once one has shown, its neighbours open without the delay, and only one shows at a time.
-->
<!--
  Every `Tooltip` works alone, mounting its own provider; inside this one it
  shares it instead. Wrap a toolbar, a button row or the whole app. `Toolbar`
  wraps its controls in one already.
-->
<script lang="ts">
  import { Tooltip } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import { markTooltipProvider } from './tooltip-context.ts';

  interface Props {
    /**
     * Milliseconds of hover before the first tooltip opens.
     * @defaultValue `400`
     */
    openDelay?: number | undefined;
    /**
     * Milliseconds after one closes during which the next opens at once.
     * @defaultValue `300`
     */
    skipDelay?: number | undefined;
    /** The tooltips, and anything else. */
    children: Snippet<[]>;
  }

  let { openDelay = 400, skipDelay = 300, children }: Props = $props();

  markTooltipProvider();
</script>

<Tooltip.Provider delayDuration={openDelay} skipDelayDuration={skipDelay}>
  {@render children()}
</Tooltip.Provider>
