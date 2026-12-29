<!-- A ScrollRegion of a fixed size whose content can grow and shrink. Inline styles, as the suite loads no Tailwind. -->
<script lang="ts">
  import ScrollRegion from '../../../src/lib/layout/ScrollRegion.svelte';

  interface Props {
    rows?: number | undefined;
    wide?: boolean | undefined;
    dir?: 'ltr' | 'rtl' | undefined;
  }

  let { rows: initialRows = 3, wide = false, dir = 'ltr' }: Props = $props();
  // svelte-ignore state_referenced_locally
  let rows = $state(initialRows);
</script>

<button type="button" onclick={() => (rows = 2)}>Fewer</button>
<button type="button" onclick={() => (rows = 40)}>More</button>
<ScrollRegion
  label="Release notes"
  {dir}
  style="overflow: auto; width: 200px; height: 100px"
  data-testid="region"
>
  {#each { length: rows }, index (index)}
    <p style="margin: 0; height: 20px; width: {wide ? '600px' : 'auto'}">Line {index + 1}</p>
  {/each}
</ScrollRegion>
<button type="button">After</button>
