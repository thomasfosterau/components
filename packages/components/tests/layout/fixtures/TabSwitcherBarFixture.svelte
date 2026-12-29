<!-- `TabSwitcherBar` over a small in-memory tab list, under a hotkey registry; overview opens and closes are logged for the test to read. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { setComponentsContext } from '../../../src/lib/context.svelte.ts';
  import { createHotkeyRegistry } from '../../../src/lib/hotkeys/context.svelte.ts';
  import HotkeyProvider from '../../../src/lib/hotkeys/HotkeyProvider.svelte';
  import TabSwitcherBar from '../../../src/lib/layout/TabSwitcherBar.svelte';
  import type { TabShortcuts } from '../../../src/lib/layout/TabSwitcherBar.svelte';
  import type { AppTabCard } from '../../../src/lib/layout/app-tabs.ts';

  interface Props {
    initial: readonly AppTabCard[];
    start?: string | undefined;
    shortcuts?: TabShortcuts | false | undefined;
    withActions?: boolean;
    dir?: 'ltr' | 'rtl';
  }

  let { initial, start, shortcuts, withActions = true, dir }: Props = $props();
  setComponentsContext({ direction: () => dir });
  createHotkeyRegistry({ isAdmin: () => false });

  let tabs = $state(untrack(() => [...initial]));
  let current = $state(untrack(() => start ?? initial[0]?.id ?? ''));
  let log = $state<string[]>([]);
  let created = 0;

  const page = $derived(tabs.find((tab) => tab.id === current));
</script>

<h1>{page?.title ?? 'No tab'}</h1>
<ul data-testid="log">
  {#each log as entry, index (index)}
    <li>{entry}</li>
  {/each}
</ul>

<TabSwitcherBar
  {tabs}
  {current}
  {shortcuts}
  onswitch={(id) => {
    current = id;
  }}
  onoverview={() => {
    log = [...log, 'overview'];
  }}
  onnew={
    withActions
      ? () => {
          created += 1;
          const tab = { id: `new-${created}`, title: `New page ${created}` };
          tabs = [...tabs, tab];
          current = tab.id;
        }
      : undefined
  }
  onclosetab={
    withActions
      ? (id) => {
          const at = tabs.findIndex((tab) => tab.id === id);
          tabs = tabs.filter((tab) => tab.id !== id);
          current = tabs[Math.min(at, tabs.length - 1)]?.id ?? '';
        }
      : undefined
  }
/>
<HotkeyProvider />
