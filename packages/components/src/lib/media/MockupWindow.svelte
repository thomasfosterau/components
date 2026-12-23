<!-- @component
A bare desktop window drawn around its content, on daisyUI's `mockup-window`.
-->
<!--
  ARIA contract: the frame is a plain `<div>`, and its content keeps its own
  semantics. The window's dots are daisyUI's `::before`, so they are silent.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** The content inside the window. */
    children: Snippet<[]>;
  }

  let { children, class: className, ...rest }: Props = $props();
</script>

<div {...rest} class={['mockup-window border border-base-300 bg-base-100', className]}>
  <div class="border-t border-base-300 bg-base-200">
    {@render children()}
  </div>
</div>
