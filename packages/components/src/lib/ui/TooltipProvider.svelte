<!-- @component
Shares one tooltip state among the `Tooltip`s inside it: once one has shown, its neighbours open without the delay, and only one shows at a time.
-->
<!--
  Every `Tooltip` works alone; inside this one they share its delays. Wrap a toolbar, a button row or the whole app. `Toolbar`
  wraps its controls in one already.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { createTooltipGroup, setTooltipGroup } from './tooltip-context.ts';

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

  setTooltipGroup(
    createTooltipGroup(
      () => openDelay,
      () => skipDelay,
    ),
  );
</script>

{@render children()}
