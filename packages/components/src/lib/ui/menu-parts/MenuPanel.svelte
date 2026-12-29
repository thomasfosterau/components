<!-- @component
The popup of every menu, in the browser's top layer; internal, not exported.
-->
<!-- What bits-ui positions is the wrapper around its content, so that is the popover. The styles undo the browser's own for one. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';

  interface Props {
    props: Record<string, unknown>;
    wrapperProps: Record<string, unknown>;
    children: Snippet<[]>;
  }

  let { props, wrapperProps, children }: Props = $props();

  const show: Attachment<HTMLElement> = (wrapper) => {
    wrapper.showPopover();
  };
</script>

<div
  {...wrapperProps}
  popover="manual"
  style="right: auto; bottom: auto; margin: 0; border: 0; padding: 0; overflow: visible; background: none; color: inherit; {wrapperProps[
    'style'
  ]}"
  {@attach show}
>
  <div {...props}>{@render children()}</div>
</div>
