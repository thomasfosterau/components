<!--
  The content of a `PopoutWindow`, mounted into the other window's body:
  bits-ui popups open there too, not in the opener.
-->
<script lang="ts">
  import { BitsConfig } from 'bits-ui';
  import type { Snippet } from 'svelte';

  interface Props {
    body: HTMLElement;
    children: Snippet<[]>;
  }

  let { body, children }: Props = $props();
</script>

<BitsConfig defaultPortalTo={body}>
  {@render children()}
</BitsConfig>
