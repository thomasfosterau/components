<!-- A Slider under an optional DirectionProvider, plus one outside any provider. -->
<script lang="ts">
  import Slider from '../../../src/lib/fields/Slider.svelte';
  import DirectionProvider from '../../../src/lib/ui/DirectionProvider.svelte';
  import type { Direction } from '../../../src/lib/context.svelte.ts';

  interface Props {
    dir?: Direction | undefined;
  }

  let { dir }: Props = $props();
</script>

{#if dir === undefined}
  <Slider label="Inside" value={5} max={10} />
{:else}
  <DirectionProvider {dir}>
    <Slider label="Inside" value={5} max={10} />
  </DirectionProvider>
{/if}
