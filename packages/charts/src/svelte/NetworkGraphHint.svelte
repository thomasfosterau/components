<!--
@component
The passing gesture hint over a `NetworkGraph`; internal, not exported. Screen readers get the graph's instructions instead.
-->
<script lang="ts">
  interface Props {
    label: string;
    shown: boolean;
  }

  let { label, shown }: Props = $props();
</script>

<div
  class={[
    'pointer-events-none absolute inset-0 flex items-end justify-center p-4 transition-opacity motion-reduce:transition-none',
    shown ? 'opacity-100' : 'opacity-0',
  ]}
  aria-hidden="true"
  data-network-hint
>
  {#if label !== ''}
    <p
      class="bg-neutral text-neutral-content rounded-box px-3 py-2 text-center text-sm forced-colors:border"
    >
      {label}
    </p>
  {/if}
</div>
