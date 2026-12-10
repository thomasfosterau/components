<script module lang="ts">
  import { ChevronDown } from '@lucide/svelte';
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import Slider from '../../lib/fields/Slider.svelte';
  import Button from '../../lib/ui/Button.svelte';
  import DirectionProvider from '../../lib/ui/DirectionProvider.svelte';
  import DropdownMenu from '../../lib/ui/DropdownMenu.svelte';
  import MenuItem from '../../lib/ui/MenuItem.svelte';
  import MenuSub from '../../lib/ui/MenuSub.svelte';

  const { Story } = defineMeta({
    title: 'UI/DirectionProvider',
    component: DirectionProvider,
    parameters: {
      docs: {
        description: {
          component:
            'Tells the components inside it which way text runs, so arrow keys follow it: in RTL, ← moves a slider forward and → opens a submenu on the left. It draws nothing and sets no `dir`; set `dir` on the element yourself. Without a provider, components follow the document’s direction.',
        },
      },
    },
  });
</script>

<Story name="Right to left" asChild>
  <div dir="rtl" class="flex max-w-md flex-col gap-8 p-6">
    <DirectionProvider dir="rtl">
      <Slider label="ساعات الشمس" value={6} max={12} />
      <DropdownMenu label="القائمة">
        {#snippet trigger({ props })}
          <Button {...props} variant="ghost">
            القائمة
            <ChevronDown class="size-4" aria-hidden="true" />
          </Button>
        {/snippet}
        <MenuItem onSelect={() => undefined}>فتح</MenuItem>
        <MenuSub label="تصدير">
          <MenuItem onSelect={() => undefined}>CSV</MenuItem>
          <MenuItem onSelect={() => undefined}>PDF</MenuItem>
        </MenuSub>
      </DropdownMenu>
    </DirectionProvider>
  </div>
</Story>
