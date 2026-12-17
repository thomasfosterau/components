<script lang="ts">
  import { Announcer } from '../../../src/lib/ui/announcer.svelte.ts';
  import LiveRegion from '../../../src/lib/ui/LiveRegion.svelte';

  interface Props {
    text: string;
  }

  let { text }: Props = $props();
  const announcer = new Announcer();
</script>

<button type="button" onclick={() => announcer.say(text)}>Say</button>
<LiveRegion {announcer} />
