<!-- @component
A browser window drawn around its content (a screenshot or a live demo), on daisyUI's `mockup-browser`.
-->
<!--
  ARIA contract: the frame is a plain `<div>`, and its content keeps its own
  semantics. The address bar is decoration (`aria-hidden`), never an
  `<input>`, so it adds no focus stop or unlabelled control: put a URL that
  matters in the content's `alt` or a `Figure` caption.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** Text shown in the address bar: display only, never an input. */
    url?: string | undefined;
    /** The page inside the frame. */
    children: Snippet<[]>;
  }

  let { url, children, class: className, ...rest }: Props = $props();
</script>

<div {...rest} class={['mockup-browser border border-base-300 bg-base-100', className]}>
  <div class="mockup-browser-toolbar" aria-hidden="true">
    <div class="input">{url ?? ''}</div>
  </div>
  <div class="border-t border-base-300 bg-base-200">
    {@render children()}
  </div>
</div>
