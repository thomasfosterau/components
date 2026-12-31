<!--
@component
`NetworkGraph`'s alternative: every node, its kind and what it links to; internal, not exported.
-->
<script lang="ts">
  import type { NetworkNeighbour, NetworkNode } from './network.ts';
  import { safeNetworkHref } from './safe-href.ts';

  interface Props {
    nodes: readonly NetworkNode[];
    neighbours: ReadonlyMap<string, readonly NetworkNeighbour[]>;
    caption: string;
    /** Visible, rather than for screen readers only. */
    shown: boolean;
  }

  let { nodes, neighbours, caption, shown }: Props = $props();
</script>

<div class={shown ? 'overflow-x-auto' : 'sr-only'}>
  {#if shown}
    <p class="font-semibold">{caption}</p>
  {/if}
  <ul aria-label={caption} class="space-y-2">
    {#each nodes as node (node.id)}
      {const links = $derived(neighbours.get(node.id) ?? [])}
      <li>
        <a
          class="link font-medium"
          href={safeNetworkHref(node.href)}
          tabindex={shown ? undefined : -1}
        >
          {node.label}
        </a>
        <span class="text-base-content/70 text-sm">({node.kind})</span>
        {#if links.length > 0}
          <ul class="ml-5 list-disc">
            {#each links as link, index (index)}
              <li>
                <span class="text-base-content/70 text-sm">{link.edge.kind}:</span>
                <a
                  class="link"
                  href={safeNetworkHref(link.node.href)}
                  tabindex={shown ? undefined : -1}
                >
                  {link.node.label}
                </a>
              </li>
            {/each}
          </ul>
        {/if}
      </li>
    {/each}
  </ul>
</div>
