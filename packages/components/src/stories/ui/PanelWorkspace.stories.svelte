<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import FloatingPanel from '../../lib/ui/FloatingPanel.svelte';
  import PanelWorkspace from '../../lib/ui/PanelWorkspace.svelte';

  const { Story } = defineMeta({
    title: 'UI/PanelWorkspace',
    component: PanelWorkspace,
    parameters: {
      docs: {
        description: {
          component:
            'Several floating panels in one area. The Window menu lists them and tiles or cascades them; a minimised panel goes to the tray below, and F6 moves between the panels.',
        },
      },
    },
  });
</script>

<Story name="Three panels" asChild>
  <PanelWorkspace label="Garden plan" class="bg-base-200 rounded-box h-[28rem] p-2">
    <FloatingPanel title="Layers" rect={{ x: 16, y: 16, width: 240, height: 180 }}>
      <ul class="flex flex-col gap-1 text-sm">
        <li>
          <label class="flex gap-2">
            <input type="checkbox" class="checkbox checkbox-sm" checked /> Beds
          </label>
        </li>
        <li>
          <label class="flex gap-2">
            <input type="checkbox" class="checkbox checkbox-sm" /> Irrigation
          </label>
        </li>
      </ul>
    </FloatingPanel>
    <FloatingPanel title="Legend" rect={{ x: 280, y: 40, width: 220, height: 160 }}>
      <p class="text-sm">Green beds are planted; grey beds are resting.</p>
    </FloatingPanel>
    <FloatingPanel title="Plants" rect={{ x: 120, y: 200, width: 260, height: 180 }}>
      <p class="text-sm">Basil, tomato, broad beans.</p>
    </FloatingPanel>
  </PanelWorkspace>
</Story>
