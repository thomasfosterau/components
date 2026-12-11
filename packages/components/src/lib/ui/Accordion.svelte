<!-- @component
A stack of headed, collapsible sections, with single- or multi-open behaviour.
-->
<!--
  Accordion — a vertical stack of `AccordionItem`s, each a real heading whose
  button expands its panel. `type="single"` keeps at most one open (an FAQ, a
  care guide by season); `type="multiple"` lets any number open.

  Why not a stack of `Disclosure`s: `<summary>` has an implicit button role
  whose children are presentational, so a heading inside it drops out of the
  heading tree, and native `<details name>` groups have no "which one is
  open" value and no "keep one open" rule. A single `Disclosure` stays
  native; this is for the heading-structured, coordinated case.

  ARIA and keyboard contract (APG Accordion): each trigger is a native
  button with `aria-expanded`, so Enter / Space toggle it, and ↑ / ↓ and
  Home / End move between enabled headers (`list-navigation.ts`, wrapping).
  Each header is a native `<h{headingLevel}>`, we wire
  `aria-controls` from the button to its panel, and make each panel a
  `region` labelled by its button. With `required`, the open item's button
  reports `aria-disabled="true"`, so a reader isn't offered an action that
  does nothing. With `searchable` (the default) a closed panel keeps
  `hidden="until-found"`, so find-in-page still reaches it and opens it, the
  one advantage `<details>` had.

  `headingLevel`, `variant`, `joined` and `searchable` reach the items
  through context (`accordion-context.ts`), so they cannot drift per item.
  A closed panel always stays mounted (`hidden`), so its state — a form, a
  video — survives closing; the Kit's `keepMounted` is the only behaviour.

  Arrow keys: kept. The APG pattern made ↑ / ↓ between headers optional and
  the Kit drops them, but they cost nothing for a reader who doesn't use
  them and save Tab presses for one who does. `orientation="horizontal"`
  moves them to ← / →. A test pins both.

  Animating a panel: each panel carries `--accordion-panel-height` and
  `--accordion-panel-width` (its measured size) and
  `data-state="open" | "closed"`, plus `data-starting-style` /
  `data-ending-style` while it enters and leaves; a closing panel stays
  visible until its transitions finish, so a transition on
  `height: var(--accordion-panel-height)` can run both ways.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { getComponentsContext, readingDirection } from '../context.svelte.ts';
  import { setAccordionContext } from './accordion-context.ts';
  import { target } from './list-navigation.ts';
  import type { DisclosureVariant, HeadingLevel } from './tones.ts';

  type Props = Omit<HTMLAttributes<HTMLDivElement>, 'onchange'> & {
    /**
     * The level of each item's heading.
     * @defaultValue `3`
     */
    headingLevel?: HeadingLevel | undefined;
    /**
     * The expand marker, shared with `Disclosure`.
     * @defaultValue `'arrow'`
     */
    variant?: DisclosureVariant | undefined;
    /**
     * Join the items into one bordered block (daisyUI `join join-vertical`).
     * @defaultValue `true`
     */
    joined?: boolean | undefined;
    /**
     * Keep closed panels reachable by find-in-page (`hidden="until-found"`).
     * @defaultValue `true`
     */
    searchable?: boolean | undefined;
    /**
     * Which arrows move between headers: ↑ / ↓, or ← / → for a row of items.
     * @defaultValue `'vertical'`
     */
    orientation?: 'vertical' | 'horizontal' | undefined;
    /** Disable every item. */
    disabled?: boolean | undefined;
    /** The `AccordionItem`s. */
    children: Snippet<[]>;
  } & (
      | {
          /** At most one item open. */
          type: 'single';
          /** The open item's value, `''` for none. Bindable. */
          value?: string | undefined;
          /**
           * Refuse to close the open item, so exactly one stays open once one is.
           * @defaultValue `false`
           */
          required?: boolean | undefined;
        }
      | {
          /** Any number of items open. */
          type: 'multiple';
          /** The open items' values. Bindable. */
          value?: readonly string[] | undefined;
          required?: undefined;
        }
    );

  let {
    type,
    value = $bindable(),
    required = false,
    headingLevel = 3,
    variant = 'arrow',
    joined = true,
    searchable = true,
    orientation = 'vertical',
    disabled = false,
    children,
    class: className,
    onkeydown: onKeydownProp,
    ...rest
  }: Props = $props();

  function openValues(): readonly string[] {
    if (value === undefined || value === '') return [];
    return typeof value === 'string' ? [value] : value;
  }

  setAccordionContext({
    headingLevel: () => headingLevel,
    variant: () => variant,
    joined: () => joined,
    searchable: () => searchable,
    isOpen: (item) => openValues().includes(item),
    isLocked: (item) => type === 'single' && required && value === item,
    disabled: () => disabled,
    toggle,
  });

  const components = getComponentsContext();
  let root = $state<HTMLDivElement>();

  function toggle(item: string): void {
    const open = openValues().includes(item);
    if (type === 'single') {
      // `required`: closing the open item is refused.
      if (open && required) return;
      value = open ? '' : item;
    } else {
      value = open ? openValues().filter((other) => other !== item) : [...openValues(), item];
    }
  }

  /** This accordion's own triggers, not those of an accordion nested in a panel. */
  function triggers(): HTMLButtonElement[] {
    if (!root) return [];
    const own = root.querySelectorAll<HTMLButtonElement>('[data-accordion-trigger]');
    return [...own].filter((trigger) => trigger.closest('[data-accordion-root]') === root);
  }

  function onkeydown(event: KeyboardEvent & { currentTarget: HTMLDivElement }): void {
    onKeydownProp?.(event);
    if (event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const list = triggers();
    const index = list.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    const next = target(event.key, {
      index,
      count: list.length,
      loop: 'wrap',
      available: (at) => !list[at]?.disabled,
      orientation,
      dir: readingDirection(components, root),
    });
    if (next === undefined) return;
    event.preventDefault();
    if (next >= 0) list[next]?.focus();
  }

  const horizontal = $derived(orientation === 'horizontal');
  const rootClass = $derived([
    'w-full',
    horizontal && 'flex',
    joined && (horizontal ? 'join' : 'join join-vertical'),
    className,
  ]);
</script>

<div
  {...rest}
  bind:this={root}
  data-accordion-root=""
  data-orientation={orientation}
  {onkeydown}
  class={rootClass}
>
  {@render children()}
</div>
