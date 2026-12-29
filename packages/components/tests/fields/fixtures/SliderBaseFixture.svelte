<!-- Two thumbs on a 200px track laid out with inline styles (the suite loads no CSS), echoing the values. -->
<script lang="ts">
  import SliderBase from '../../../src/lib/fields/SliderBase.svelte';
  import type { ThumbCollision } from '../../../src/lib/fields/slider-keys.ts';

  interface Props {
    collision?: ThumbCollision | undefined;
    onCommit?: ((values: readonly number[]) => void) | undefined;
  }

  let { collision = 'swap', onCommit }: Props = $props();
  let values = $state<readonly number[]>([20, 60]);
</script>

<SliderBase
  {values}
  onValues={(next) => (values = next)}
  {onCommit}
  min={0}
  max={100}
  step={1}
  orientation="horizontal"
  dir="ltr"
  {collision}
  style="display: block; width: 200px; height: 20px;"
>
  {#snippet thumb({ index, props })}
    <span
      {...props}
      aria-label={index === 0 ? 'Low' : 'High'}
      style="{props['style']} top: 0; width: 10px; height: 20px;"
    ></span>
  {/snippet}
</SliderBase>
<output data-testid="values">{values.join(',')}</output>
