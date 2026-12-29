<!-- @component
One top-level menu of a `Menubar`: its trigger ("File") and the menu it opens.
-->
<script lang="ts">
  import { Menubar } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import MenuPanel from './menu-parts/MenuPanel.svelte';

  interface Props {
    /** The trigger's text, and the open menu's accessible name. */
    label: string;
    /** Identifies the menu in the bar's `value`. Minted when omitted. */
    value?: string | undefined;
    /**
     * Shown but not openable.
     * @defaultValue `false`
     */
    disabled?: boolean | undefined;
    /**
     * Alignment of the menu against its trigger.
     * @defaultValue `'start'`
     */
    align?: 'start' | 'center' | 'end' | undefined;
    /** Extra classes on the `<ul class="menu">`. */
    class?: string | undefined;
    /** The menu's items. */
    children: Snippet<[]>;
  }

  let {
    label,
    value,
    disabled = false,
    align = 'start',
    class: className,
    children,
  }: Props = $props();

  const uid = $props.id();
</script>

<Menubar.Menu value={value ?? uid}>
  <Menubar.Trigger {disabled} class="btn btn-ghost btn-sm data-[state=open]:btn-active">
    {label}
  </Menubar.Trigger>
  <Menubar.Portal>
    <Menubar.Content {align} sideOffset={4} class="z-50">
      {#snippet child({ props, wrapperProps })}
        <MenuPanel {props} {wrapperProps}>
          <ul
            role="none"
            class={[
              'menu bg-base-100 rounded-box w-56 p-2 shadow-md forced-colors:border',
              className,
            ]}
          >
            {@render children()}
          </ul>
        </MenuPanel>
      {/snippet}
    </Menubar.Content>
  </Menubar.Portal>
</Menubar.Menu>
