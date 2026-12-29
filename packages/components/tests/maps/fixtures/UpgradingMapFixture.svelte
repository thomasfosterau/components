<!-- Fixture for `UpgradingMap`: an `<img>` and a test engine as its two halves. -->
<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import DynamicMap from '../../../src/lib/maps/DynamicMap.svelte';
  import UpgradingMap from '../../../src/lib/maps/UpgradingMap.svelte';
  import type { MapEngine } from '../../../src/lib/maps/engine.ts';

  interface Props extends Omit<
    ComponentProps<typeof UpgradingMap>,
    'placeholder' | 'live' | 'alt'
  > {
    engine: MapEngine;
  }

  let { engine, ...rest }: Props = $props();

  const picture =
    'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="320" height="180"/%3E';
  const style = { kind: 'url', url: 'https://example.test/style.json' } as const;
  const camera = { centre: { longitude: 144.963, latitude: -37.814 }, zoom: 13 };
</script>

<UpgradingMap alt="The site" {...rest}>
  {#snippet placeholder({ alt, ...props })}
    <img src={picture} width="320" height="180" {alt} {...props} />
  {/snippet}
  {#snippet live(props)}
    <DynamicMap {engine} {style} {camera} height={180} {...props} />
  {/snippet}
</UpgradingMap>
