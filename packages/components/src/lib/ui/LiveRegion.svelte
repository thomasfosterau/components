<!-- @component
A visually hidden live region that reads an `Announcer`'s message.
-->
<script lang="ts">
  import type { Announcer } from './announcer.svelte.ts';

  interface Props {
    /** The announcer whose `say` calls this region reads out. */
    announcer: Announcer;
    /**
     * `polite` waits for the screen reader to finish; `assertive` interrupts it.
     * @defaultValue `'polite'`
     */
    politeness?: 'polite' | 'assertive' | undefined;
  }

  let { announcer, politeness = 'polite' }: Props = $props();
</script>

<div
  role={politeness === 'assertive' ? 'alert' : 'status'}
  aria-live={politeness}
  aria-atomic="true"
  class="sr-only"
>
  {announcer.message}
</div>
