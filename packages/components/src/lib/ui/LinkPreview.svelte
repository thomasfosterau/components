<!-- @component
A card of supplementary detail shown while a link is hovered or keyboard-focused (a taxon's photo, an author's bio).
-->
<!--
  LinkPreview — the link stays an ordinary link; the card is extra.

  The card is SUPPLEMENTARY: it is not focusable and not in the Tab order
  (its contents are taken out), and on touch, where nothing hovers, it
  never shows. So nothing essential may live only in it, and nothing in it
  may be interactive: a button there is unreachable by keyboard. Interactive
  content belongs in a `Popover`.

  It opens on hover and on keyboard focus (not on the focus a click gives,
  so a click just navigates), closes on leave, blur and Escape, and bridges
  the gap so the pointer can move onto it, which covers WCAG 1.4.13. The link
  gets no `role`, `aria-haspopup` or `aria-expanded`, which would promise a
  dialog a screen reader can never open. The card is `popover="hint"`, as a
  `Tooltip` is.

  A link that wraps onto several lines is a set of line boxes, and its
  bounding box can sit far from where the reader is looking. The card is
  placed against the line the pointer last rested on (the first line for
  keyboard focus).

  `load` runs the first time the card opens, with a signal aborted if it
  closes first; a `Skeleton` (`role="status"`, `loadingLabel`) shows
  meanwhile, and the result is kept for later opens.
-->
<script lang="ts" generics="T">
  import { onMount, untrack, type Snippet } from 'svelte';
  import { createAttachmentKey } from 'svelte/attachments';
  import { tabbables } from './focus-scope.ts';
  import { hoverIntent } from './hover-intent.ts';
  import Overlay from './Overlay.svelte';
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
  /** Focus opened it, so the pointer leaving doesn't close it. */
  let focused = $state(false);

  /** The line box under a point, or `undefined` off every line. */
  function lineAt(element: HTMLElement, x: number, y: number): number | undefined {
    const index = [...element.getClientRects()].findIndex(
      (rect) => y >= rect.top && y <= rect.bottom && x >= rect.left - 1 && x <= rect.right + 1,
    );
    return index === -1 ? undefined : index;
  }

  const hover = hoverIntent({
    trigger: () => link,
    openDelay: () => openDelay,
    closeDelay: () => closeDelay,
    onOpen: () => {
      open = true;
    },
    onClose: () => {
      if (!selecting()) close();
    },
  });

  const close = (): void => {
    hover.cancel();
    open = false;
    focused = false;
  };

  const triggerProps: Record<string, unknown> = {
    'data-link-preview-trigger': '',
    onpointerenter: (event: PointerEvent) => {
      track(event);
      hover.onpointerenter(event);
    },
    onpointerleave: (event: PointerEvent) => {
      if (!focused) hover.onpointerleave(event);
    },
    onpointermove: (event: PointerEvent) => track(event),
    onfocus: (event: FocusEvent) => {
      if (!(
        event.currentTarget instanceof Element && event.currentTarget.matches(':focus-visible')
      ))
        return;
      if (!open) line = 0;
      focused = true;
      hover.open();
    },
    onblur: () => {
      focused = false;
      hover.close();
    },
    [createAttachmentKey()]: (element: HTMLElement) => {
      link = element;
      return () => {
        if (link === element) link = null;
      };
    },
  };

  const track = (event: PointerEvent): void => {
    if (link !== null && !open) line = lineAt(link, event.clientX, event.clientY) ?? line;
  };

  let card: HTMLElement | undefined;
  /** Text in the card is selected or being selected: the reader isn't done with it. */
  const selecting = (): boolean => {
    const selection = document.getSelection();
    return (
      card !== undefined && selection?.isCollapsed === false && card.contains(selection.anchorNode)
    );
  };

  /** Keep everything in the card, loaded content included, out of the Tab order. */
  const untabbable = (element: HTMLElement): (() => void) => {
    card = element;
    const skip = (): void => {
      for (const stop of tabbables(element)) stop.tabIndex = -1;
    };
    skip();
    const observer = new MutationObserver(skip);
    observer.observe(element, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      card = undefined;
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

  // An effect, so a bound `open` set by the caller loads too.
  $effect(() => {
    const next = open;
    untrack(() => openChanged(next));
  });

  onMount(() => () => {
    hover.cancel();
    controller?.abort();
  });
</script>

{@render trigger({ props: triggerProps })}
<Overlay
  {open}
  kind="hint"
  trigger={() => link}
  onDismiss={close}
  place={{ side, align, offset: sideOffset, line: () => line, hideWhenDetached: false }}
  data-link-preview-content=""
  class={['card card-border bg-base-100 rounded-box z-50 w-80 p-4 shadow-md', className]}
  {@attach untabbable}
  {@attach !focused && hover.follow}
>
  {#if phase === 'loading'}
    <Skeleton variant="text" lines={3} label={loadingLabel} />
  {:else if phase === 'failed'}
    <p class="text-base-content/70 text-sm">{errorLabel}</p>
  {:else}
    {@render children({ data })}
  {/if}
</Overlay>
