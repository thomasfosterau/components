<!-- @component
The top-layer panel `Popover`, `Tooltip`, `LinkPreview` and `PopoverTip` share; internal, not exported.
-->
<!--
  Overlay — a `popover` element placed against its trigger. It renders in
  the dialog or panel the trigger is in, else in `<body>`: beside the trigger
  it would take a `join`'s last corner and inherit the text around it. It
  isn't rendered on the server, where a block inside a paragraph would break
  the markup.
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { layer, portal, type LayerKind } from './layer.ts';
  import { positioned, type PositionedOptions } from './positioned.ts';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    open: boolean;
    kind: LayerKind;
    /** The element that opens it. */
    trigger: () => HTMLElement | null | undefined;
    /** Escape, a press outside or the browser closed it. */
    onDismiss: () => void;
    onEscape?: (() => void) | undefined;
    /** How to place it; `anchor` is the trigger unless given. */
    place: Omit<PositionedOptions, 'anchor'> & Partial<Pick<PositionedOptions, 'anchor'>>;
    /** Keep the element, hidden, while closed. */
    keep?: boolean | undefined;
    children: Snippet<[]>;
  }

  let {
    open,
    kind,
    trigger,
    onDismiss,
    onEscape,
    place,
    keep = false,
    class: className,
    children,
    ...rest
  }: Props = $props();

  let mounted = $state(false);
  onMount(() => {
    mounted = true;
  });
</script>

{#if mounted && (open || keep)}
  <div
    {...rest}
    popover={kind}
    data-state={open ? 'open' : 'closed'}
    class={['text-base-content overflow-visible', className]}
    {@attach portal(trigger)}
    {@attach open && positioned({ anchor: trigger, ...place })}
    {@attach open && layer({ kind, trigger, onDismiss, onEscape })}
  >
    {@render children()}
  </div>
{/if}
