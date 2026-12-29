<!-- @component
Content that can be popped out into a separate always-on-top window (Document Picture-in-Picture, or a popup where the browser has none) and brought back: a timer, a video's notes, a chat beside another app.
-->
<!--
  PopoutWindow — the content stays one Svelte tree: popping out mounts it into
  the other window's body with this component's contexts, so it keeps its
  state, links and locale. The other window gets the page's stylesheets and
  the `<html>` lang, dir, class and data-theme, kept in step while it is open.

  Focus moves into the window when it opens and back to the pop-out button
  when it closes, whether by "Bring back" or by the window's own close button.
  While it is out, a `role="status"` placeholder says where the content went
  and offers to bring it back; a refused window (a blocked popup) is
  announced in the same region.
-->
<script lang="ts">
  import { getAllContexts, mount, onMount, tick, unmount, type Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import PopoutBody from './PopoutBody.svelte';
  import {
    attachPopout,
    focusInto,
    openPopoutWindow,
    type PopoutMode,
    type PopoutSize,
  } from './popout.ts';

  interface Props extends Omit<
    HTMLAttributes<HTMLDivElement>,
    'title' | 'children' | 'placeholder'
  > {
    /** The window's title, and what the placeholder says went out. */
    title: string;
    /** The content, rendered here or in the other window. */
    children: Snippet<[]>;
    /**
     * Whether the content is out in its own window. Bindable; setting it `true` needs a user gesture in most browsers.
     * @defaultValue `false`
     */
    popped?: boolean | undefined;
    /**
     * `'pip'` asks for an always-on-top Document Picture-in-Picture window, falling back to a popup; `'popup'` always opens a popup.
     * @defaultValue `'pip'`
     */
    mode?: PopoutMode | undefined;
    /**
     * The window's size in CSS pixels.
     * @defaultValue `{ width: 420, height: 320 }`
     */
    size?: PopoutSize | undefined;
    /** Shown in place while the content is out, inside the status region; replaces the default text and button. */
    placeholder?: Snippet<[{ dockBack: () => void }]> | undefined;
    /**
     * The button that opens the window.
     * @defaultValue `'Open in a separate window'`
     */
    popOutLabel?: string | undefined;
    /**
     * The placeholder's button that brings the content back.
     * @defaultValue `'Bring back'`
     */
    dockLabel?: string | undefined;
    /**
     * What the placeholder says while the content is out.
     * @defaultValue `` (title) => `Showing ${title} in a separate window.` ``
     */
    placeholderLabel?: ((title: string) => string) | undefined;
    /**
     * What is announced when the browser refuses the window.
     * @defaultValue `'The window couldn’t open. Allow pop-ups for this site, then try again.'`
     */
    unsupportedLabel?: string | undefined;
  }

  let {
    title,
    children,
    popped = $bindable(false),
    mode = 'pip',
    size = { width: 420, height: 320 },
    placeholder,
    popOutLabel = 'Open in a separate window',
    dockLabel = 'Bring back',
    placeholderLabel = (name: string) => `Showing ${name} in a separate window.`,
    unsupportedLabel = 'The window couldn’t open. Allow pop-ups for this site, then try again.',
    class: className,
    ...rest
  }: Props = $props();

  const contexts = getAllContexts();
  let blocked = $state(false);
  let popOutButton = $state<HTMLButtonElement>();
  let away: { readonly window: Window; readonly close: () => void } | undefined;
  let opening = false;

  const dock = async (): Promise<void> => {
    const current = away;
    away = undefined;
    current?.close();
    popped = false;
    await tick();
    popOutButton?.focus();
  };

  /** The opened window, or `undefined` when the browser refused it. */
  const request = async (opener: Window): Promise<Window | undefined> => {
    opening = true;
    blocked = false;
    try {
      return await openPopoutWindow(opener, mode, size);
    } finally {
      opening = false;
    }
  };

  const popOut = async (): Promise<void> => {
    const opener = popOutButton?.ownerDocument.defaultView ?? undefined;
    if (away !== undefined || opening || opener === undefined) return;
    const win = await request(opener);
    if (win === undefined) {
      blocked = true;
      popped = false;
      return;
    }
    away = {
      window: win,
      close: attachPopout({
        opener,
        win,
        title,
        content: (body) => {
          const component = mount(PopoutBody, {
            target: body,
            props: { body, children },
            context: contexts,
          });
          return () => void unmount(component);
        },
        onClosed: () => void dock(),
      }),
    };
    popped = true;
    await tick();
    focusInto(win);
  };

  /** Follow a bound `popped` set from outside. */
  $effect(() => {
    if (popped && away === undefined) void popOut();
    else if (!popped && away !== undefined) void dock();
  });

  onMount(() => () => {
    const current = away;
    away = undefined;
    current?.close();
  });
</script>

<div {...rest} class={['popout-window', className]} data-popped={popped ? '' : undefined}>
  <!-- One region, present from the start, so what it says is announced. -->
  <div role="status" class="flex flex-wrap items-center gap-2 text-sm empty:hidden">
    {#if popped}
      {#if placeholder}
        {@render placeholder({ dockBack: () => void dock() })}
      {:else}
        <span>{placeholderLabel(title)}</span>
        <button type="button" class="btn btn-sm btn-ghost" onclick={() => void dock()}>
          {dockLabel}
        </button>
      {/if}
    {:else if blocked}
      <span class="text-error">{unsupportedLabel}</span>
    {/if}
  </div>
  {#if !popped}
    <button
      type="button"
      class="btn btn-sm btn-ghost"
      bind:this={popOutButton}
      onclick={() => void popOut()}
    >
      {popOutLabel}
    </button>
    {@render children()}
  {/if}
</div>
