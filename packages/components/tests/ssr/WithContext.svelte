<!-- Renders `component` with the props `setup` returns, calling `setup` during init so it can publish context. -->
<script lang="ts">
  import { untrack, type Component } from 'svelte';

  interface Props {
    component: Component<Record<string, unknown>>;
    setup: () => Record<string, unknown>;
  }

  const props: Props = $props();
  const Inner = $derived(props.component);
  // Once, at init: setup publishes context, which only init may do.
  const innerProps = untrack(() => props.setup());
</script>

<Inner {...innerProps} />
