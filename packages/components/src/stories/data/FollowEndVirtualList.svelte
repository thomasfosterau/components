<!-- A log that appends a line every second; `followEnd` keeps the newest in view until the reader scrolls up. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import VirtualList from '../../lib/data/VirtualList.svelte';

  const reading = (id: number) => ({ id, text: `Sensor reading ${id + 1}` });

  let lines = $state(Array.from({ length: 40 }, (_, index) => reading(index)));

  onMount(() => {
    const timer = setInterval(() => {
      lines = [...lines, reading(lines.length)];
    }, 1000);
    return () => clearInterval(timer);
  });
</script>

<VirtualList
  items={lines}
  key={(line) => line.id}
  estimateSize={32}
  followEnd
  label="Sensor log"
  class="border-base-300 h-64 rounded-box border"
>
  {#snippet row(line)}
    <p class="px-3 py-1 font-mono text-sm">{line.text}</p>
  {/snippet}
</VirtualList>
