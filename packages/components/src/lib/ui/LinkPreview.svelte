<!-- @component
A card of supplementary detail shown while a link is hovered or keyboard-focused (a taxon's photo, an author's bio), on bits-ui's `LinkPreview`.
-->
<!--
  LinkPreview — the link stays an ordinary link; the card is extra.

  The card is SUPPLEMENTARY: it is not focusable and not in the Tab order
  (bits-ui takes its contents out), and on touch, where nothing hovers, it
  never shows. So nothing essential may live only in it, and nothing in it
  may be interactive: a button there is unreachable by keyboard. Interactive
  content belongs in a `Popover`.

  ARIA contract: bits-ui opens the card on hover and on keyboard focus (not
  on the focus a click gives, so a click just navigates), closes it on
  leave, blur and Escape, and bridges the gap so the pointer can move onto
  it, which covers WCAG 1.4.13. It also gives the trigger `role="button"`,
  `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`; those are
  dropped from the props spread on the link, because they would turn a
  link into a button and promise a dialog a screen reader can never open.

  A link that wraps onto several lines is a set of line boxes, and its
  bounding box can sit far from where the reader is looking. The card is
  placed against the line the pointer last rested on (the first line for
  keyboard focus), as Floating UI's `inline()` would.

  `load` runs the first time the card opens, with a signal aborted if it
  closes first; a `Skeleton` (`role="status"`, `loadingLabel`) shows
  meanwhile, and the result is kept for later opens.
-->
<script lang="ts" generics="T">
  import { LinkPreview } from 'bits-ui';
  import { onMount, untrack, type Snippet } from 'svelte';
  import { createAttachmentKey } from 'svelte/attachments';
  import Skeleton from './Skeleton.svelte';

  interface Props {
    /** Whether the card is shown. Bindable. */
    open?: boolean | undefined;
    /**
     * Hover time before opening, in milliseconds.
     * @defaultValue `700`
     */
    openDelay?: number | undefined;
    /**
     * Time after leaving before closing, in milliseconds.
     * @defaultValue `300`
     */
    closeDelay?: number | undefined;
    /**
     * Which side of the link the card opens on.
     * @defaultValue `'bottom'`
     */
    side?: 'top' | 'right' | 'bottom' | 'left' | undefined;
    /**
     * Alignment against the link.
     * @defaultValue `'start'`
     */
    align?: 'start' | 'center' | 'end' | undefined;
    /**
     * Distance in pixels from the link.
     * @defaultValue `8`
     */
    sideOffset?: number | undefined;
    /** Fetch the card's data the first time it opens; the signal aborts if it closes first. */
    load?: ((signal: AbortSignal) => Promise<T>) | undefined;
    /**
     * The skeleton's accessible name while `load` runs.
     * @defaultValue `'Loading preview'`
     */
    loadingLabel?: string | undefined;
    /**
     * Shown when `load` fails.
     * @defaultValue `'Preview unavailable'`
     */
    errorLabel?: string | undefined;
    /** The link: spread `props` onto your own `Link` or anchor. */
    trigger: Snippet<[{ props: Record<string, unknown> }]>;
    /** The card's body; `data` is what `load` resolved, or `undefined` without one. */
    children: Snippet<[{ data: T | undefined }]>;
    /** Extra classes on the card. */
    class?: string | undefined;
  }

  let {
    open = $bindable(false),
    openDelay = 700,
    closeDelay = 300,
    side = 'bottom',
    align = 'start',
    sideOffset = 8,
    load,
    loadingLabel = 'Loading preview',
    errorLabel = 'Preview unavailable',
    trigger,
    children,
    class: className,
  }: Props = $props();

  let phase = $state<'idle' | 'loading' | 'ready' | 'failed'>('idle');
  let data: T | undefined = $state.raw();
  let controller: AbortController | undefined;

  let link: HTMLElement | null = null;
  /** Which of the link's line boxes the card is placed against. */
  let line = 0;

  /** The line box under a point, or `undefined` off every line. */
  function lineAt(element: HTMLElement, x: number, y: number): number | undefined {
    const index = [...element.getClientRects()].findIndex(
      (rect) => y >= rect.top && y <= rect.bottom && x >= rect.left - 1 && x <= rect.right + 1,
    );
    return index === -1 ? undefined : index;
  }

  /** A virtual anchor: the chosen line box of the link, or its whole box on one line. */
  const anchor = {
    getBoundingClientRect: (): DOMRect => {
      if (link === null) return new DOMRect();
      const rects = link.getClientRects();
      return rects.length > 1 ? (rects[Math.min(line, rects.length - 1)] ?? rects[0]!) : link.getBoundingClientRect();
    },
    get contextElement(): HTMLElement | undefined {
      return link ?? undefined;
    },
  };

  type Handler<E extends Event> = ((event: E) => void) | undefined;

  /** A link's props without the button and dialog semantics bits-ui adds, tracking the line under the pointer. */
  const linkProps = (props: Record<string, unknown>): Record<string, unknown> => {
    const {
      role: _role,
      'aria-haspopup': _haspopup,
      'aria-expanded': _expanded,
      'aria-controls': _controls,
      ...kept
    } = props;
    const move = kept['onpointermove'] as Handler<PointerEvent>;
    const focus = kept['onfocus'] as Handler<FocusEvent>;
    return {
      ...kept,
      onpointermove: (event: PointerEvent) => {
        if (link !== null && !open) line = lineAt(link, event.clientX, event.clientY) ?? line;
        move?.(event);
      },
      onfocus: (event: FocusEvent) => {
        rearm();
        if (!open) line = 0;
        focus?.(event);
      },
      [createAttachmentKey()]: (element: HTMLElement) => {
        link = element;
        return () => {
          if (link === element) link = null;
        };
      },
    };
  };

  const fetchPreview = async (loader: (signal: AbortSignal) => Promise<T>): Promise<void> => {
    controller = new AbortController();
    const { signal } = controller;
    phase = 'loading';
    try {
      const result = await loader(signal);
      if (signal.aborted) return;
      data = result;
      phase = 'ready';
    } catch {
      if (!signal.aborted) phase = 'failed';
    }
  };

  const openChanged = (next: boolean): void => {
    if (next && load !== undefined && (phase === 'idle' || phase === 'failed')) {
      void fetchPreview(load);
    }
    if (!next && phase === 'loading') {
      controller?.abort();
      phase = 'idle';
    }
  };

  // An effect rather than bits-ui's `onOpenChange`, so a bound `open` set by
  // the caller loads too.
  $effect(() => {
    const next = open;
    untrack(() => openChanged(next));
  });

  onMount(() => () => controller?.abort());

  // bits-ui closes on Escape after `closeDelay`, and a pointer resting on the
  // card cancels that; Escape must dismiss at once (WCAG 1.4.13).
  const dismiss = (event: KeyboardEvent): void => {
    event.preventDefault();
    open = false;
    dismissed = true;
  };

  // A card that opened under a resting pointer can get its pointerenter a
  // frame later, after an Escape, and bits-ui reopens on it. Once dismissed,
  // it stays shut until the pointer really moves or the link takes focus again.
  let dismissed = false;
  const setOpen = (next: boolean): void => {
    if (!next || !dismissed) open = next;
  };
  const rearm = (): void => {
    dismissed = false;
  };
</script>

<svelte:document onpointermove={rearm} />

<LinkPreview.Root bind:open={() => open, setOpen} {openDelay} {closeDelay} ignoreNonKeyboardFocus>
  <LinkPreview.Trigger>
    {#snippet child({ props })}
      {@render trigger({ props: linkProps(props) })}
    {/snippet}
  </LinkPreview.Trigger>
  <LinkPreview.Portal>
    <LinkPreview.Content
      {side}
      {align}
      {sideOffset}
      customAnchor={anchor}
      onEscapeKeydown={dismiss}
      class={['card card-border bg-base-100 rounded-box z-50 w-80 p-4 shadow-md', className]}
    >
      {#if phase === 'loading'}
        <Skeleton variant="text" lines={3} label={loadingLabel} />
      {:else if phase === 'failed'}
        <p class="text-base-content/70 text-sm">{errorLabel}</p>
      {:else}
        {@render children({ data })}
      {/if}
    </LinkPreview.Content>
  </LinkPreview.Portal>
</LinkPreview.Root>
