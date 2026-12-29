<!-- @component
An area for several `FloatingPanel`s, like a desktop's windows: a Window menu that lists them and tiles or cascades them, and a tray of the minimised ones.
-->
<!--
  PanelWorkspace — panels inside it stay inside its area and register with
  it. The Window menu (an APG menu button) is the keyboard path to every
  panel, minimised ones included; F6 cycles the panels, as it does anywhere.
  A minimised panel leaves the area for the tray, a toolbar of restore
  buttons, and focus follows it there.
-->
<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import type { HTMLAttributes } from 'svelte/elements';
  import { SvelteMap, SvelteSet } from 'svelte/reactivity';
  import DropdownMenu from './DropdownMenu.svelte';
  import MenuItem from './MenuItem.svelte';
  import MenuRadioGroup from './MenuRadioGroup.svelte';
  import MenuRadioItem from './MenuRadioItem.svelte';
  import MenuSeparator from './MenuSeparator.svelte';
  import {
    cascadeRects,
    innerSize,
    setPanelWorkspace,
    tileRects,
    type WorkspacePanel,
  } from './panel-workspace.ts';
  import Toolbar from './Toolbar.svelte';
  import ToolbarButton from './ToolbarButton.svelte';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
    /** The `FloatingPanel`s. */
    children: Snippet<[]>;
    /**
     * The workspace's accessible name.
     * @defaultValue `'Workspace'`
     */
    label?: string | undefined;
    /**
     * Show the Window menu.
     * @defaultValue `true`
     */
    windowMenu?: boolean | undefined;
    /**
     * The Window menu's button.
     * @defaultValue `'Window'`
     */
    windowMenuLabel?: string | undefined;
    /**
     * The menu's group of open panels.
     * @defaultValue `'Open panels'`
     */
    panelsLabel?: string | undefined;
    /**
     * Minimises the front panel.
     * @defaultValue `'Minimise'`
     */
    minimizeLabel?: string | undefined;
    /**
     * Lays the panels out side by side.
     * @defaultValue `'Tile'`
     */
    tileLabel?: string | undefined;
    /**
     * Stacks the panels from the top-left corner.
     * @defaultValue `'Cascade'`
     */
    cascadeLabel?: string | undefined;
    /**
     * Closes every panel.
     * @defaultValue `'Close all'`
     */
    closeAllLabel?: string | undefined;
    /**
     * The tray of minimised panels.
     * @defaultValue `'Minimised panels'`
     */
    trayLabel?: string | undefined;
    /**
     * A tray button's name.
     * @defaultValue `(title) => \`Restore ${title}\``
     */
    restoreLabel?: ((title: string) => string) | undefined;
  }

  let {
    children,
    label = 'Workspace',
    windowMenu = true,
    windowMenuLabel = 'Window',
    panelsLabel = 'Open panels',
    minimizeLabel = 'Minimise',
    tileLabel = 'Tile',
    cascadeLabel = 'Cascade',
    closeAllLabel = 'Close all',
    trayLabel = 'Minimised panels',
    restoreLabel = (title: string) => `Restore ${title}`,
    class: className,
    ...rest
  }: Props = $props();

  let area = $state<HTMLDivElement>();
  const panels = new SvelteSet<WorkspacePanel>();
  const trayButtons = new SvelteMap<WorkspacePanel, HTMLElement>();

  setPanelWorkspace({
    boundary: () => area,
    register: (panel) => {
      panels.add(panel);
      return () => panels.delete(panel);
    },
    minimized: (panel) => {
      void tick().then(() => trayButtons.get(panel)?.focus());
    },
  });

  const open = $derived([...panels].filter((panel) => panel.open()));
  const placed = $derived(open.filter((panel) => panel.stage() !== 'minimized'));
  const tray = $derived(open.filter((panel) => panel.stage() === 'minimized'));
  const front = $derived(placed.toSorted((a, b) => b.z() - a.z())[0]);

  const arrange = (layout: typeof tileRects): void => {
    const rects = layout(placed.length, innerSize(area));
    placed.forEach((panel, index) => {
      const rect = rects[index];
      if (rect) {
        panel.setRect(rect);
        panel.raise();
      }
    });
  };

  const closeAll = (): void => {
    for (const panel of open) {
      panel.close();
    }
  };

  const trayButton =
    (panel: WorkspacePanel): Attachment<HTMLElement> =>
    (node) => {
      trayButtons.set(panel, node);
      return () => trayButtons.delete(panel);
    };
</script>

<section
  {...rest}
  aria-label={label}
  class={className}
  style:display="flex"
  style:flex-direction="column"
>
  {#if windowMenu}
    <div class="flex items-center gap-2 pb-1">
      <DropdownMenu label={windowMenuLabel} align="start">
        {#snippet trigger({ props })}
          <button {...props} type="button" class="btn btn-sm btn-ghost">{windowMenuLabel}</button>
        {/snippet}
        <MenuRadioGroup
          label={panelsLabel}
          value={front ? String(open.indexOf(front)) : undefined}
          onValueChange={(value) => open[Number(value)]?.activate()}
        >
          {#each open as panel, index (panel)}
            <MenuRadioItem value={String(index)}>{panel.title()}</MenuRadioItem>
          {/each}
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuItem disabled={front === undefined} onSelect={() => front?.setStage('minimized')}>
          {minimizeLabel}
        </MenuItem>
        <MenuItem disabled={placed.length === 0} onSelect={() => arrange(tileRects)}>
          {tileLabel}
        </MenuItem>
        <MenuItem disabled={placed.length === 0} onSelect={() => arrange(cascadeRects)}>
          {cascadeLabel}
        </MenuItem>
        <MenuItem disabled={open.length === 0} onSelect={closeAll}>{closeAllLabel}</MenuItem>
      </DropdownMenu>
    </div>
  {/if}
  <div
    bind:this={area}
    style:position="relative"
    style:flex="1 1 0%"
    style:min-height="0"
    style:overflow="hidden"
  >
    {#if area}
      {@render children()}
    {/if}
  </div>
  {#if tray.length > 0}
    <Toolbar label={trayLabel} class="pt-1">
      {#each tray as panel (panel)}
        <ToolbarButton
          size="sm"
          {@attach trayButton(panel)}
          aria-label={restoreLabel(panel.title())}
          onclick={() => panel.activate()}
        >
          {panel.title()}
        </ToolbarButton>
      {/each}
    </Toolbar>
  {/if}
</section>
