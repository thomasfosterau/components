<!-- @component
The interactive MapLibre GL map, wired to the engine-neutral DynamicMap and with a fallback when WebGL is unavailable.
-->
<script lang="ts">
  import { untrack, type ComponentProps } from 'svelte';
  import { DynamicMap as EngineDynamicMap } from '@thomasfosterau/components/maps';
  import { createMaplibreEngine } from './engine.ts';

  interface Props extends Omit<ComponentProps<typeof EngineDynamicMap>, 'engine'> {
    /** Where your bundler serves MapLibre's worker: `import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'` with Vite. */
    workerUrl: string;
  }

  let { workerUrl, ...rest }: Props = $props();
  const engine = createMaplibreEngine({ workerUrl: untrack(() => workerUrl) });
</script>

<EngineDynamicMap {engine} {...rest} />
