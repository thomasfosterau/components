<!-- @component
A placeholder picture first, upgraded to a live map on hydration, when it scrolls into view, or when the reader asks for it (`upgrade`). An engine package supplies both halves as snippets; most apps want its `Map` instead.
-->
<!--
  The placeholder is what the server and the first client frame render, so the
  map is visible at once, at the right size. The live map mounts beneath it
  from an effect, and the placeholder stays on top until that map has painted
  or failed, so the reader never sees an empty box.

  ## ARIA contract

  One name, `alt`, serves both halves: the placeholder's alternative text and
  the live map's accessible name. While the placeholder covers a loading live
  map it is hidden from assistive tech, so the name is not read twice.
-->
<script module lang="ts">
  /** What the `placeholder` snippet spreads onto its `<img>`. */
  export interface MapPlaceholderProps {
    readonly alt: string;
    readonly 'aria-hidden'?: 'true';
    readonly class: string;
    readonly loading: 'eager' | 'lazy';
    readonly fetchpriority?: 'high';
  }

  /** What the `live` snippet spreads onto its `DynamicMap`. */
  export interface MapLiveProps {
    readonly label: string;
    readonly class: string;
    readonly onSettle: () => void;
    readonly [attachment: symbol]: Attachment<HTMLElement>;
  }
</script>

<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { createAttachmentKey, type Attachment } from 'svelte/attachments';

  interface Props {
    /** The picture shown first; spread the props onto its `<img>`. */
    placeholder: Snippet<[MapPlaceholderProps]>;
    /** The interactive map; spread the props onto a `DynamicMap`. */
    live: Snippet<[MapLiveProps]>;
    /** What this map tells the reader; `''` only where it is decoration. */
    alt: string;
    /**
     * Whether to upgrade to the live map at all.
     * @defaultValue `true`
     */
    interactive?: boolean | undefined;
    /**
     * When the placeholder becomes the live map: on hydration, once it nears
     * the viewport, or only when the reader presses the explore button over it.
     * @defaultValue `'hydrate'`
     */
    upgrade?: 'hydrate' | 'visible' | 'interaction' | undefined;
    /**
     * The explore button's text and accessible name, with `upgrade="interaction"`.
     * @defaultValue `'Explore the map'`
     */
    exploreLabel?: string | undefined;
    /**
     * Load the placeholder straight away with high priority, for a map above
     * the fold; otherwise it loads lazily.
     * @defaultValue `false`
     */
    eager?: boolean | undefined;
    /** Extra classes for both halves, merged last. */
    class?: string | undefined;
  }

  let {
    placeholder,
    live,
    alt,
    interactive = true,
    upgrade = 'hydrate',
    exploreLabel = 'Explore the map',
    eager = false,
    class: className,
  }: Props = $props();

  // Set on mount at the earliest, which never runs during SSR, so the first
  // painted frame is always the placeholder, on the server and on the client.
  let upgraded = $state(false);
  // Only a press of the explore button moves focus; the other modes swap
  // under a reader who may be elsewhere on the page.
  let pressed = $state(false);
  // The live map has painted or failed, so the placeholder over it can go.
  let settled = $state(false);

  onMount(() => {
    if (interactive && upgrade === 'hydrate') upgraded = true;
  });

  // The margin starts the download a little before the map scrolls in.
  const upgradeWhenVisible: Attachment<HTMLElement> = (node) => {
    if (!interactive || upgrade !== 'visible') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        upgraded = true;
        observer.disconnect();
      },
      { rootMargin: '200px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  };

  const explore = () => {
    pressed = true;
    upgraded = true;
  };

  const showExplore = $derived(interactive && upgrade === 'interaction' && !upgraded);
  const loading = $derived(
    eager ? ({ loading: 'eager', fetchpriority: 'high' } as const) : ({ loading: 'lazy' } as const),
  );
  // Over a loading live map the placeholder is hidden from assistive tech, so
  // the map is named once, and transparent to the pointer.
  const placeholderProps: MapPlaceholderProps = $derived(
    upgraded
      ? {
          ...loading,
          alt: '',
          'aria-hidden': 'true',
          class: ['col-start-1 row-start-1 pointer-events-none relative z-10', className].join(' '),
        }
      : { ...loading, alt, class: ['col-start-1 row-start-1', className].join(' ') },
  );
  const focusWhenPressed = createAttachmentKey();
  const liveProps: MapLiveProps = $derived({
    label: alt,
    class: ['col-start-1 row-start-1', className].join(' '),
    onSettle: () => {
      settled = true;
    },
    [focusWhenPressed]: (node: HTMLElement) => {
      if (pressed) node.focus();
    },
  });
</script>

<div class={['grid', !upgraded && 'w-fit max-w-full']} {@attach upgradeWhenVisible}>
  {#if upgraded}
    {@render live(liveProps)}
  {/if}
  {#if !settled}
    {@render placeholder(placeholderProps)}
  {/if}
  {#if showExplore}
    <button
      type="button"
      class="group col-start-1 row-start-1 flex cursor-pointer items-end justify-end p-3"
      onclick={explore}
    >
      <span class="btn btn-sm btn-neutral shadow-lg group-focus-visible:outline-2">
        {exploreLabel}
      </span>
    </button>
  {/if}
</div>
