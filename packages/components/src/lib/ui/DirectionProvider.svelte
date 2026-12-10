<!-- @component
Tells the components inside it which way text runs, so their arrow keys follow it. Draws nothing and sets no `dir`; the nearest provider wins.
-->
<!--
  DirectionProvider — overrides the components context's `direction` for
  its subtree, keeping the rest of the parent context. Wrap the app once
  (next to `dir` on `<html>`), or a region whose direction differs. With
  none above it, a component falls back to the document's direction.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { getComponentsContext, setComponentsContext, type Direction } from '../context.svelte.ts';

  interface Props {
    /** Which way text runs inside. */
    dir: Direction;
    /** The region it applies to. */
    children: Snippet<[]>;
  }

  let { dir, children }: Props = $props();

  setComponentsContext({ ...getComponentsContext(), direction: () => dir });
</script>

{@render children()}
