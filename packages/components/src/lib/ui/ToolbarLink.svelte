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

  interface Props extends Omit<HTMLAnchorAttributes, 'children'> {
    /** App-relative path, resolved through the context's `href()`. */
    href: string;
    /** The link text; its accessible name. */
    children: Snippet<[]>;
  }

  let { href, children, class: className, ...rest }: Props = $props();

  const context = getComponentsContext();
</script>

<a {...rest} data-roving-item href={context.href(href)} class={['btn btn-ghost btn-sm', className]}>
  {@render children()}
</a>
