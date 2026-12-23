<!-- @component
A phone drawn around a screen's content (usually an `Image`), on daisyUI's `mockup-phone`.
-->
<!--
  ARIA contract: the frame is a plain `<div>`, and its content keeps its own
  semantics; the camera notch is `aria-hidden`. daisyUI paints the frame in
  fixed colours, so the body and border are overridden with theme tokens.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** The screen's content: typically an `Image`, which the display sizes to cover. */
    children: Snippet<[]>;
  }

  let { children, class: className, ...rest }: Props = $props();
</script>

<div {...rest} class={['mockup-phone border-base-content/40 bg-neutral', className]}>
  <div class="mockup-phone-camera bg-neutral" aria-hidden="true"></div>
  <div class="mockup-phone-display bg-base-200">
    {@render children()}
  </div>
</div>
