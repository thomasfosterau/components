<!-- @component
One open tab as a card: its page's image, title, description and opening lines, as the Wikipedia app shows its tabs, rather than a screenshot.
-->
<!--
  TabCard — the face of a tab in `TabOverview`. Presentational: it renders no
  control of its own, so it can sit inside the overview's button (and so
  holds no heading, which a button may not contain). The image is decorative,
  since the title beside it names the tab.
-->
<script lang="ts">
  import type { AppTabCard } from './app-tabs.ts';

  interface Props {
    /** The tab to show. */
    tab: AppTabCard;
    /** Marks the tab the reader is on. */
    current?: boolean | undefined;
    /** Extra classes, merged last. */
    class?: string | undefined;
  }

  let { tab, current = false, class: className }: Props = $props();
</script>

<span
  class={[
    'card card-sm bg-base-100 block h-full overflow-hidden text-start shadow-sm',
    current && 'ring-primary ring-2',
    className,
  ]}
>
  {#if tab.image}
    <img src={tab.image.src} alt="" class="aspect-video w-full object-cover" loading="lazy" />
  {:else}
    <span class="bg-base-200 block aspect-video w-full" aria-hidden="true"></span>
  {/if}
  <span class="card-body block">
    <span class="card-title line-clamp-2 block text-base">{tab.title}</span>
    {#if tab.description}
      <span class="text-base-content/70 line-clamp-1 block text-sm">{tab.description}</span>
    {/if}
    {#if tab.extract}
      <span class="line-clamp-3 block text-sm">{tab.extract}</span>
    {/if}
  </span>
</span>
