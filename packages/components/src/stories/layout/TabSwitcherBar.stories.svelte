<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import TabSwitcherBar from '../../lib/layout/TabSwitcherBar.svelte';
  import type { AppTabCard } from '../../lib/layout/app-tabs.ts';

  const { Story } = defineMeta({
    title: 'Layout/TabSwitcherBar',
    component: TabSwitcherBar,
    parameters: {
      docs: {
        description: {
          component:
            "A bottom toolbar for an app's own tabs: swipe the title sideways to move between tabs, tap the count for the overview, long-press or right-click it for New tab and Close tab.",
        },
      },
    },
  });

  const initial: readonly AppTabCard[] = [
    { id: 'ada', title: 'Ada Lovelace' },
    { id: 'engine', title: 'Analytical Engine' },
    { id: 'babbage', title: 'Charles Babbage' },
  ];
</script>

<script lang="ts">
  let tabs = $state([...initial]);
  let current = $state('engine');
  let overviews = $state(0);
  let added = 0;
  const shown = $derived(tabs.find((tab) => tab.id === current));

  function addTab(): void {
    added += 1;
    tabs.push({ id: `blank-${added}`, title: `Blank tab ${added}` });
    current = `blank-${added}`;
  }
  function dropTab(id: string): void {
    const at = tabs.findIndex((tab) => tab.id === id);
    tabs.splice(at, 1);
    current = tabs[Math.min(at, tabs.length - 1)]?.id ?? '';
  }
</script>

<Story name="Bar" asChild>
  <div class="flex h-80 max-w-sm flex-col border">
    <article class="flex-1 space-y-2 p-6">
      <h1 class="text-2xl font-bold">{shown?.title ?? 'No tab open'}</h1>
      <p>Overview opened {overviews} times.</p>
    </article>
    <TabSwitcherBar
      {tabs}
      {current}
      onswitch={(id) => {
        current = id;
      }}
      onoverview={() => {
        overviews += 1;
      }}
      onnew={addTab}
      onclosetab={dropTab}
      class="border-t"
    />
  </div>
</Story>
