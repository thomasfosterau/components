<!-- @component
One top-level entry of a horizontal `NavigationMenu`: a trigger and its panel, or a link; internal, not exported.
-->
<script lang="ts">
  import { ChevronDown } from '@lucide/svelte';
  import { NavigationMenu } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import { getComponentsContext } from '../context.svelte.ts';
  import { resolveSafeHref } from '../links/safe-href.ts';
  import { tabbables } from '../ui/focus-scope.ts';
  import NavigationMenuPanel from './NavigationMenuPanel.svelte';
  import { holdsCurrentPage } from './navigation-sections.ts';
  import type { NavigationSection } from './types.ts';

  interface Props {
    section: NavigationSection;
    openOnHover: boolean;
    panel: Snippet<[NavigationSection]> | undefined;
  }

  let { section, openOnHover, panel }: Props = $props();

  const context = getComponentsContext();

  const holdsCurrent = $derived(holdsCurrentPage(section, context.isCurrent));

  /** Tab from the last thing in the panel, which leaves it. */
  const leavesForward = (event: KeyboardEvent & { currentTarget: HTMLElement }): boolean =>
    event.key === 'Tab' &&
    !event.shiftKey &&
    event.target === tabbables(event.currentTarget).at(-1);

  /**
   * The browser alone takes that Tab to the next trigger. bits-ui would first
   * focus an element before the panel, from which Firefox goes back into it.
   */
  const unlessLeaving =
    (theirs: unknown) =>
    (event: KeyboardEvent & { currentTarget: HTMLElement }): void => {
      if (!leavesForward(event) && typeof theirs === 'function') theirs(event);
    };
</script>

<NavigationMenu.Item value={section.label} {openOnHover} class="relative">
  {#if section.links !== undefined}
    <NavigationMenu.Trigger
      class="btn btn-ghost btn-sm group"
      aria-current={holdsCurrent ? 'true' : undefined}
    >
      {section.label}
      <ChevronDown
        class="size-4 group-data-[state=open]:rotate-180 motion-safe:transition-transform"
        aria-hidden="true"
      />
    </NavigationMenu.Trigger>
    <NavigationMenu.Content
      class="card card-border bg-base-100 rounded-box absolute start-0 top-full z-50 mt-2 w-[min(32rem,90vw)] p-4 shadow-md"
    >
      {#snippet child({ props })}
        <div {...props} onkeydown={unlessLeaving(props.onkeydown)}>
          {#if panel}
            {@render panel(section)}
          {:else}
            <NavigationMenuPanel links={section.links ?? []} />
          {/if}
        </div>
      {/snippet}
    </NavigationMenu.Content>
  {:else if section.href !== undefined}
    <NavigationMenu.Link
      href={resolveSafeHref(section.href, false, (path) => context.href(path))}
      active={context.isCurrent(section.href)}
      aria-current={context.isCurrent(section.href) ? 'page' : undefined}
      class="btn btn-ghost btn-sm"
    >
      {section.label}
    </NavigationMenu.Link>
  {/if}
</NavigationMenu.Item>
