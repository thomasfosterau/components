<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import UpgradingMap from '../../lib/maps/UpgradingMap.svelte';

  const { Story } = defineMeta({
    title: 'Maps/UpgradingMap (engine-neutral)',
    component: UpgradingMap,
    tags: ['autodocs'],
  });

  const camera = { centre: { longitude: 144.963, latitude: -37.814 }, zoom: 13 };
  const style = { kind: 'url', url: 'https://example.test/style.json' } as const;
  const picture = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#dde5d0"/><path d="M0 120h640M0 240h640M160 0v360M320 0v360M480 0v360" stroke="#fff" stroke-width="12"/></svg>',
  )}`;
</script>

<script lang="ts">
  import DynamicMap from '../../lib/maps/DynamicMap.svelte';
  import { createTestMapEngine } from '../../lib/testing/index.ts';

  const engine = createTestMapEngine();
</script>

<Story name="Waits for the reader" asChild>
  <UpgradingMap alt="The site’s location" upgrade="interaction">
    {#snippet placeholder({ alt, ...props })}
      <img src={picture} width="640" height="360" {alt} {...props} />
    {/snippet}
    {#snippet live(props)}
      <DynamicMap {engine} {style} {camera} height={360} {...props} />
    {/snippet}
  </UpgradingMap>
</Story>
