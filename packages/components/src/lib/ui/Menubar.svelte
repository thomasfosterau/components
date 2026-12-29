<!-- @component
A desktop-app menu bar (File · Edit · View) on bits-ui's `Menubar`: one Tab stop, arrow keys between its `MenubarMenu`s.
-->
<!--
  Menubar — the persistent row of top-level menus an editor puts above its
  canvas. A row of `DropdownMenu`s would be one Tab stop each and none of
  the cross-menu behaviour; this is the APG menubar, on bits-ui `Menubar`.

  ARIA and keyboard contract: bits-ui supplies `role="menubar"`, the
  triggers' `role="menuitem"` with `aria-haspopup="menu"`, `aria-expanded`
  and `aria-controls` while open, the content's `aria-labelledby` back to its
  trigger, roving focus and typeahead. We add the bar's name (`label` →
  `aria-label`) and the reading direction from the components context.

  | Key | Effect |
  | --- | --- |
  | ← / → on a trigger | Previous / next trigger (wraps with `loop`) |
  | ↓ / Enter / Space | Open the menu and focus its first item |
  | ← / → with a menu open | Close it and open the neighbour |
  | Escape | Close and return focus to the trigger |

  A trigger's name never changes with its state ("View" stays "View").

  Moving the pointer over another trigger while a menu is open switches to
  that menu, as in a desktop menu bar. After a key press, that waits until
  the pointer really moves: a pointer resting where the bar renders gets its
  `pointerenter` late, and would otherwise pull the menu away from the one
  the keyboard just opened.

  Items are the same `MenuItem`, `MenuSeparator`, `MenuCheckboxItem`,
  `MenuRadioGroup`, `MenuRadioItem` and `MenuSub` a `DropdownMenu` takes:
  the bar lends them bits-ui's menu parts through context. It lives in its
  own `/menubar` entry, as `ContextMenu` does, so the menu runtime never
  reaches the root barrel.
-->
<script lang="ts">
  import { Menubar } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { getComponentsContext, readingDirection } from '../context.svelte.ts';
  import { chain } from './chain.ts';
  import { menuParts } from './menu-parts/parts.ts';
  import { setMenuParts } from './menu-parts/menu-parts.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'dir'> {
    /** Accessible name of the bar ("Editor"). */
    label: string;
    /**
     * The open menu's `value`, `''` when none is open. Bindable, so a hotkey can open "View".
     * @defaultValue `''`
     */
    value?: string | undefined;
    /**
     * Arrow keys wrap from the last menu to the first.
     * @defaultValue `true`
     */
    loop?: boolean | undefined;
    /** The `MenubarMenu`s. */
    children: Snippet<[]>;
  }

  let {
    label,
    value = $bindable(''),
    loop = true,
    children,
    class: className,
    ...rest
  }: Props = $props();

  const context = getComponentsContext();
  setMenuParts(menuParts('dropdown'));

  /** A key was pressed and the pointer hasn't moved since. */
  let pointerResting = false;
  const noteKey = (): void => {
    pointerResting = true;
  };
  const moved = (): void => {
    pointerResting = false;
  };
  /** Captured on the bar, so a trigger never hears a `pointerenter` the pointer didn't make. */
  const ignoreRestingPointer = (event: PointerEvent): void => {
    if (pointerResting) event.stopPropagation();
  };
</script>

<svelte:document onpointermove={moved} />

<Menubar.Root bind:value {loop} dir={readingDirection(context)}>
  {#snippet child({ props })}
    <div
      {...rest}
      {...props}
      aria-label={label}
      onkeydowncapture={chain(rest.onkeydowncapture, noteKey)}
      onpointerentercapture={chain(rest.onpointerentercapture, ignoreRestingPointer)}
      class={['bg-base-100 border-base-300 flex gap-1 border-b px-2 py-1', className]}
    >
      {@render children()}
    </div>
  {/snippet}
</Menubar.Root>
