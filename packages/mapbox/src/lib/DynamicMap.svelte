<!-- @component
The interactive Mapbox GL map, wired to the engine-neutral DynamicMap and with a fallback when WebGL is unavailable.
-->
<script lang="ts">
  import { untrack, type ComponentProps } from 'svelte';
  import { DynamicMap as EngineDynamicMap } from '@thomasfosterau/components/maps';
  import { createMapboxEngine } from './engine.ts';
  import { normalizeMapStyle, type DynamicMapStyle } from './types.ts';

  interface Props extends Omit<ComponentProps<typeof EngineDynamicMap>, 'engine' | 'style'> {
    accessToken: string;
    style: DynamicMapStyle;
  }

  let { accessToken, style, ...rest }: Props = $props();
  const engine = createMapboxEngine({ accessToken: untrack(() => accessToken) });
  const normalizedStyle = $derived(normalizeMapStyle(style));
</script>

<EngineDynamicMap {engine} style={normalizedStyle} {...rest} />
