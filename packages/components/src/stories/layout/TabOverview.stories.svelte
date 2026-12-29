<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import TabOverview from '../../lib/layout/TabOverview.svelte';
  import type { AppTabCard } from '../../lib/layout/app-tabs.ts';

  const { Story } = defineMeta({
    title: 'Layout/TabOverview',
    component: TabOverview,
    parameters: {
      docs: {
        description: {
          component:
            "A Safari-style overview of an app's open tabs. The current page zooms out into its card (a view transition) and back into the card picked. Router-agnostic: it reports picks, closes and new tabs.",
        },
      },
    },
  });

  const initial: readonly AppTabCard[] = [
    {
      id: 'ada',
      title: 'Ada Lovelace',
      description: 'English mathematician (1815–1852)',
      extract:
        'Ada Lovelace was an English mathematician and writer, chiefly known for her work on the Analytical Engine.',
    },
    {
      id: 'engine',
      title: 'Analytical Engine',
      description: 'Proposed mechanical general-purpose computer',
      extract:
        'The Analytical Engine was a proposed digital mechanical general-purpose computer designed by Charles Babbage.',
    },
    { id: 'babbage', title: 'Charles Babbage', description: 'English polymath (1791–1871)' },
  ];
</script>

<script lang="ts">
  let tabs = $state([...initial]);
  let current = $state('ada');
  let overview: TabOverview | undefined = $state();
  let count = 0;
  const page = $derived(tabs.find((tab) => tab.id === current));

  const switchTo = (id: string): void => {
    current = id;
  };
  const closeTab = (id: string): void => {
    tabs = tabs.filter((tab) => tab.id !== id);
  };
  function openTab(): void {
    count += 1;
    tabs.push({ id: `blank-${count}`, title: `Blank tab ${count}` });
    current = `blank-${count}`;
  }
  async function closeAll(): Promise<void> {
    tabs.length = 0;
  }
</script>

<Story name="Overview" asChild>
  <TabOverview
    bind:this={overview}
    {tabs}
    {current}
    onpick={switchTo}
    onclose={closeTab}
    onnew={openTab}
    oncloseall={closeAll}
  >
    <article class="space-y-4 p-6">
      <h1 class="text-2xl font-bold">{page?.title ?? 'No tab open'}</h1>
      <p>{page?.extract ?? ''}</p>
      <button type="button" class="btn" onclick={() => overview?.show()}>
        Tabs ({tabs.length})
      </button>
    </article>
  </TabOverview>
</Story>
