<!-- @component
A link inside a `Toolbar`: one of its roving-focus controls, resolved through the components context.
-->
<!--
  ToolbarLink — a toolbar item styled as a small ghost button, with `href`
  resolved through `getComponentsContext().href()` like every other link in
  the library. As a `Toolbar` overflow item it takes the attributes `item`
  is given by spread.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAnchorAttributes } from 'svelte/elements';
  import { getComponentsContext } from '../context.svelte.ts';
  import { resolveSafeHref } from '../links/safe-href.ts';

  interface Props extends Omit<HTMLAnchorAttributes, 'children'> {
    /**
     * App-relative path, resolved through the context's `href()`. A scheme
     * other than `http:`, `https:`, `mailto:` or `tel:` is dropped, leaving
     * the text without a link.
     */
    href: string;
    /** The link text; its accessible name. */
    children: Snippet<[]>;
  }

  let { href, children, class: className, ...rest }: Props = $props();

  const context = getComponentsContext();
  const resolved = $derived(resolveSafeHref(href, false, (path) => context.href(path)));
</script>

<a {...rest} data-roving-item href={resolved} class={['btn btn-ghost btn-sm', className]}>
  {@render children()}
</a>
