<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import Tour from '../../lib/tips/Tour.svelte';
  import TourAnchor from '../../lib/tips/TourAnchor.svelte';
  import { createTipStore, memoryTipStorage } from '../../lib/tips/tip-store.svelte.ts';
  import type { TipConfig } from '../../lib/tips/types.ts';

  const config: TipConfig = { id: 'story-tour', title: 'Garden tour' };

  // Storage that forgets when the page does, so every visit starts the tour.
  const storyStore = () => {
    const store = createTipStore({ storage: memoryTipStorage() });
    store.register(config);
    return store;
  };

  const steps = [
    { id: 'gardens', title: 'Your gardens', message: 'Every garden you keep is listed here.' },
    {
      id: 'add',
      title: 'Add a plant',
      message: 'Start with what is already in the ground.',
      placement: 'right' as const,
    },
    {
      id: 'plan',
      title: 'The plan',
      message: 'Your beds are drawn here.',
      placement: 'top' as const,
    },
  ];

  const { Story } = defineMeta({
    title: 'Tips/Tour',
    component: Tour,
    tags: ['autodocs'],
  });
</script>

<Story name="Three steps" asChild>
  <Tour {config} store={storyStore()} {steps}>
    <div class="flex flex-col items-start gap-16 p-8 pb-24">
      <TourAnchor step="gardens"><h2 class="text-xl font-semibold">Gardens</h2></TourAnchor>
      <TourAnchor step="add">
        <button type="button" class="btn btn-primary">Add plant</button>
      </TourAnchor>
      <TourAnchor step="plan">
        <div class="bg-base-200 rounded-box h-32 w-64 p-4">Plan</div>
      </TourAnchor>
    </div>
  </Tour>
</Story>
