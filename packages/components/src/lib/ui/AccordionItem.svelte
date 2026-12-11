<!-- @component
One headed, collapsible section of an `Accordion`.
-->
<!--
  AccordionItem — a heading whose button expands a panel. Must sit inside an
  `Accordion`, which supplies the heading level, the marker and the open
  state (see `accordion-context.ts`).

  The header is a native `<h{level}>`. The daisyUI marker is the heading's
  `::after`, outside the button, so it never joins the button's accessible
  name. Find-in-page opens a closed `hidden="until-found"` panel through
  `beforematch`, as it would a `<details>`.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import type { HTMLAttributes } from 'svelte/elements';
  import { getAccordionContext } from './accordion-context.ts';
  import { collapseVariant } from './tones.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    /** Identifies the item in the `Accordion`'s `value`; defaults to a generated id. */
    value?: string | undefined;
    /** The header text, or a snippet for richer markup. */
    title: string | Snippet<[]>;
    /** Disable this item's button. */
    disabled?: boolean | undefined;
    /** Extra classes on the panel. */
    contentClass?: string | undefined;
    /** The panel's content. */
    children: Snippet<[]>;
  }

  const uid = $props.id();

  let {
    value = uid,
    title,
    disabled,
    contentClass,
    children,
    class: className,
    ...rest
  }: Props = $props();

  const accordion = getAccordionContext();
  const triggerId = `${uid}-trigger`;
  const contentId = `${uid}-content`;
  const open = $derived(accordion.isOpen(value));
  const locked = $derived(accordion.isLocked(value));
  const inert = $derived(disabled ?? accordion.disabled());
  const dataState = $derived(open ? 'open' : 'closed');
  /** A closing panel stays shown until its exit transitions finish. */
  let closing = $state(false);
  /** The open state the panel last settled into; `undefined` before the first render. */
  let settled: boolean | undefined;

  function measure(panel: HTMLElement): void {
    panel.style.setProperty('--accordion-panel-height', `${panel.scrollHeight}px`);
    panel.style.setProperty('--accordion-panel-width', `${panel.scrollWidth}px`);
  }

  /** Measures and marks the panel's entry and exit as `open` changes. */
  function presence(isOpen: boolean): Attachment<HTMLElement> {
    return (panel) => {
      const previous = settled;
      settled = isOpen;
      if (isOpen) {
        closing = false;
        panel.removeAttribute('hidden');
        panel.removeAttribute('data-ending-style');
        measure(panel);
        if (previous !== false) return;
        panel.setAttribute('data-starting-style', '');
        const frame = requestAnimationFrame(() => panel.removeAttribute('data-starting-style'));
        return () => cancelAnimationFrame(frame);
      }
      if (previous !== true) return;
      // Shown again until the exit transitions, which `data-ending-style` starts, finish.
      panel.removeAttribute('hidden');
      closing = true;
      panel.setAttribute('data-ending-style', '');
      let cancelled = false;
      const finished = panel.getAnimations().map((animation) => animation.finished);
      void Promise.allSettled(finished).then(() => {
        if (cancelled) return undefined;
        panel.removeAttribute('data-ending-style');
        closing = false;
        return undefined;
      });
      return () => {
        cancelled = true;
      };
    };
  }

  /** Find-in-page reached a closed panel: open it, as `<details>` would. */
  const onbeforematch = (): void => {
    if (!accordion.isOpen(value)) accordion.toggle(value);
  };
  const revealOnMatch: Attachment<HTMLElement> = (panel) => {
    panel.addEventListener('beforematch', onbeforematch);
    return () => panel.removeEventListener('beforematch', onbeforematch);
  };
</script>

<div
  {...rest}
  data-state={dataState}
  data-disabled={inert ? '' : undefined}
  class={[
    'collapse border-base-300 bg-base-100 border',
    open || closing ? 'collapse-open' : 'collapse-close',
    collapseVariant[accordion.variant()],
    accordion.joined() && 'join-item',
    className,
  ]}
>
  <svelte:element
    this={`h${accordion.headingLevel()}`}
    data-state={dataState}
    class="collapse-title p-0 text-base font-medium"
  >
    <button
      type="button"
      id={triggerId}
      aria-expanded={open}
      aria-controls={contentId}
      {...locked ? { 'aria-disabled': 'true' } : {}}
      disabled={inert}
      data-accordion-trigger=""
      data-state={dataState}
      onclick={() => accordion.toggle(value)}
      class="w-full cursor-pointer px-4 py-4 pe-12 text-start disabled:cursor-not-allowed disabled:opacity-60"
    >
      {#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
    </button>
  </svelte:element>
  <div
    id={contentId}
    role="region"
    aria-labelledby={triggerId}
    data-accordion-content=""
    data-state={dataState}
    hidden={open || closing ? undefined : accordion.searchable() ? 'until-found' : true}
    {@attach presence(open)}
    {@attach revealOnMatch}
    class={['collapse-content', contentClass]}
  >
    {@render children()}
  </div>
</div>
