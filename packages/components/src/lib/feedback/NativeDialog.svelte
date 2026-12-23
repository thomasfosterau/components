<!-- @component
The `<dialog>` that `Dialog`, `Drawer`, `BottomSheet`, `LeaveGuardDialog` and `Lightbox` share; internal, not exported.
-->
<!--
  NativeDialog — a `<dialog>` in the top layer, with what the element leaves
  to script: closing that can be refused, a page that doesn't scroll, Tab kept
  inside, and focus returned. It renders in the dialog or panel around it,
  else in `<body>`, and stays rendered until its closing transition ends.
-->
<script lang="ts">
  import { BitsConfig } from 'bits-ui';
  import { getContext, onMount, setContext, untrack, type Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import type { HTMLDialogAttributes } from 'svelte/elements';
  import { focusScope, lockScroll } from '../ui/focus-scope.ts';
  import { portal } from '../ui/layer.ts';
  import { dialogLayer } from './dialog-layer.ts';

  interface Props extends Omit<HTMLDialogAttributes, 'open'> {
    open: boolean;
    /** `true`: `showModal()`. `'trap-focus'`: Tab stays inside but the page works. `false`: neither. */
    modal?: boolean | 'trap-focus' | undefined;
    trigger?: (() => HTMLElement | null | undefined) | undefined;
    initialFocus?: (() => HTMLElement | null | undefined) | undefined;
    finalFocus?: (() => HTMLElement | null | undefined) | undefined;
    onEscape: () => void;
    onPressOutside: () => void;
    /** Close it, without asking. */
    onClosed: () => void;
    children: Snippet<[]>;
  }

  let {
    open,
    modal = true,
    trigger,
    initialFocus,
    finalFocus,
    onEscape,
    onPressOutside,
    onClosed,
    class: className,
    children,
    ...rest
  }: Props = $props();

  const NESTING = Symbol.for('@thomasfosterau/components/dialog');
  interface Nesting {
    /** A dialog inside this one opened; returns how to say it closed. */
    readonly opened: () => () => void;
  }
  const parent = getContext<Nesting | undefined>(NESTING);
  let nested = $state(0);
  setContext<Nesting>(NESTING, {
    opened: () => {
      nested += 1;
      const outer = parent?.opened();
      return () => {
        nested -= 1;
        outer?.();
      };
    },
  });

  let mounted = $state(false);
  onMount(() => {
    mounted = true;
  });
  /** Still rendered after closing, for the transition out. */
  let leaving = $state(false);

  /** Kept after it closes, so a popup closing inside it isn't sent to `<body>` first. */
  let panel: HTMLElement | undefined = $state.raw();

  const layer = dialogLayer({
    modal: () => modal === true,
    initialFocus: () => initialFocus?.(),
    onEscape: () => onEscape(),
    onPressOutside: () => onPressOutside(),
    onClosed: () => onClosed(),
  });
  const scope = focusScope({
    trigger: () => trigger?.(),
    entersOnOpen: () => true,
    traps: () => modal !== false,
  });

  const leave = async (element: HTMLElement): Promise<void> => {
    await Promise.allSettled(element.getAnimations().map(({ finished }) => finished));
    if (!open) leaving = false;
  };

  /** One attachment, because the page is inert until the dialog has closed and focus can only return after. */
  const shown: Attachment<HTMLDialogElement> = (element) =>
    untrack(() => {
      panel = element;
      leaving = true;
      const release = scope(element);
      const hide = layer.attach(element);
      const closed = parent?.opened();
      return () => {
        const active = document.activeElement;
        const held = active === document.body || element.contains(active);
        hide?.();
        release?.();
        closed?.();
        if (held) finalFocus?.()?.focus();
        void leave(element);
      };
    });

  $effect(() => layer.setModal(modal === true));
</script>

{#if mounted && (open || leaving)}
  <dialog
    tabindex="-1"
    {...rest}
    popover="manual"
    aria-modal={modal === true ? 'true' : undefined}
    data-state={open ? 'open' : 'closed'}
    data-nested={parent === undefined ? undefined : ''}
    data-nested-open={nested > 0 ? '' : undefined}
    style:--bits-dialog-nested-count={nested}
    class={['[&:not([open],:popover-open)]:hidden', className]}
    {@attach portal()}
    {@attach open && shown}
    {@attach open && modal === true && lockScroll}
  >
    <BitsConfig {...panel === undefined ? {} : { defaultPortalTo: panel }}>
      {@render children()}
    </BitsConfig>
  </dialog>
{/if}
