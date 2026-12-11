<!-- A link that wraps onto several lines in a narrow column. -->
<script lang="ts">
  import Link from '../../../src/lib/ui/Link.svelte';
  import LinkPreview from '../../../src/lib/ui/LinkPreview.svelte';
</script>

<p style="width: 8rem; line-height: 2rem">
  <LinkPreview openDelay={0} closeDelay={0}>
    {#snippet trigger({ props })}
      <Link {...props} href="/taxa/rosa-canina">Rosa canina, the dog rose of hedgerows</Link>
    {/snippet}
    {#snippet children()}
      <p>A scrambling wild rose.</p>
    {/snippet}
  </LinkPreview>
</p>
