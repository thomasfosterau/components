<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import DynamicMap from '../../lib/maps/DynamicMap.svelte';

  const { Story } = defineMeta({
    title: 'Maps/DynamicMap (engine-neutral)',
    component: DynamicMap,
    tags: ['autodocs'],
  });

  const camera = { centre: { longitude: 144.963, latitude: -37.814 }, zoom: 13 };
  const style = { kind: 'url', url: 'https://example.test/style.json' } as const;
</script>

<script lang="ts">
  import { createTestMapEngine } from '../../lib/testing/index.ts';

  const engine = createTestMapEngine();
</script>

<Story name="Supplied test engine" asChild>
  <DynamicMap {engine} {style} {camera} label="The site’s location" height={360} />
</Story>
