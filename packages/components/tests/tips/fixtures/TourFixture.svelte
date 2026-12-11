<!-- Three steps over three anchors; the third anchor can be left unmounted. -->
<script lang="ts">
  import Tour from '../../../src/lib/tips/Tour.svelte';
  import TourAnchor from '../../../src/lib/tips/TourAnchor.svelte';
  import type { TipStore } from '../../../src/lib/tips/tip-store.svelte.ts';
  import type { TipConfig } from '../../../src/lib/tips/types.ts';

  interface Props {
    store: TipStore;
    config: TipConfig;
    withPlan?: boolean | undefined;
    onEnd?: ((reason: 'completed' | 'dismissed') => void) | undefined;
  }

  let { store, config, withPlan = true, onEnd }: Props = $props();

  const steps = [
    { id: 'gardens', title: 'Your gardens', message: 'Every garden you keep is listed here.' },
    { id: 'add', title: 'Add a plant', message: 'Start with what is already in the ground.' },
    { id: 'plan', title: 'The plan', message: 'Your beds are drawn here.' },
  ];
</script>

<button type="button">Before</button>
<Tour {config} {store} {steps} {onEnd}>
  <TourAnchor step="gardens"><h2>Gardens</h2></TourAnchor>
  <TourAnchor step="add"><button type="button">Add plant</button></TourAnchor>
  {#if withPlan}
    <TourAnchor step="plan"><div>Plan</div></TourAnchor>
  {/if}
</Tour>
