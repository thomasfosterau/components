<!-- `TabOverview` over a small in-memory tab list: picks switch the page, closes drop a tab, New tab adds one. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { setComponentsContext } from '../../../src/lib/context.svelte.ts';
  import TabOverview from '../../../src/lib/layout/TabOverview.svelte';
  import type { AppTabCard } from '../../../src/lib/layout/app-tabs.ts';

  interface Props {
    initial: readonly AppTabCard[];
    withNew?: boolean;
    dir?: 'ltr' | 'rtl';
  }

  let { initial, withNew = true, dir }: Props = $props();
  setComponentsContext({ direction: () => dir });

  let tabs = $state(untrack(() => [...initial]));
  let current = $state(untrack(() => initial[0]?.id ?? ''));
  let open = $state(false);
  let overview: TabOverview | undefined = $state();
  let created = 0;

  const page = $derived(tabs.find((tab) => tab.id === current));
</script>

<button type="button" onclick={() => overview?.show()}>Show tabs</button>
<TabOverview
  bind:this={overview}
  bind:open
  {tabs}
  {current}
  onpick={(id) => {
    current = id;
  }}
  onclose={(id) => {
    tabs = tabs.filter((tab) => tab.id !== id);
  }}
  onnew={
    withNew
      ? () => {
          created += 1;
          const tab = { id: `new-${created}`, title: `New page ${created}` };
          tabs = [...tabs, tab];
          current = tab.id;
        }
      : undefined
  }
  oncloseall={async () => {
    tabs = [];
  }}
>
  <h1>{page?.title ?? 'No tab'}</h1>
</TabOverview>
