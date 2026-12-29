<!-- @component
Two images (or any two snippets) stacked under a divider that reveals one over the other, for before/after views. The divider is a slider thumb, so it is keyboard-operable and announces its position.
-->
<!--
  daisyUI's `diff` is not used: its divider is a CSS `resize` handle with no
  accessible value. The layers, the slider overlay and the clip are inline
  styles, not utilities: the clip follows a continuous value, and the layout
  must hold without the stylesheet (the browser tests load none).
  The divider runs on `fields/SliderBase`, as `Slider` does: arrows, Home,
  End, Page Up / Page Down, and a press anywhere on the frame.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { getComponentsContext, readingDirection } from '../context.svelte.ts';
  import SliderBase from '../fields/SliderBase.svelte';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'dir'> {
    /** The image on the leading side, revealed as the divider moves toward the trailing edge. */
    before: Snippet<[]>;
    /** The image on the trailing side. */
    after: Snippet<[]>;
    /**
     * Divider position, as a percentage of the width from the leading edge. Bindable.
     * @defaultValue `50`
     */
    value?: number | undefined;
    /**
     * Arrow-key step, in percent.
     * @defaultValue `1`
     */
    step?: number | undefined;
    /**
     * Reading direction; in `'rtl'` the leading image is on the right and the keys flip.
     * @defaultValue the components context's direction, else the document's
     */
    dir?: 'ltr' | 'rtl' | undefined;
    /**
     * Accessible name of the divider.
     * @defaultValue `'Comparison position'`
     */
    sliderLabel?: string | undefined;
    /** Visible caption over the leading image, e.g. "March". */
    beforeLabel?: string | undefined;
    /** Visible caption over the trailing image, e.g. "November". */
    afterLabel?: string | undefined;
    /**
     * The divider's spoken value.
     * @defaultValue `` (v) => `${v}% ${beforeLabel ?? 'before'}` ``
     */
    valueText?: ((value: number) => string) | undefined;
    /** Fired once per finished interaction (pointer-up, or a key press). */
    onCommit?: ((value: number) => void) | undefined;
  }

  let {
    before,
    after,
    value = $bindable(50),
    step = 1,
    dir: dirProp,
    sliderLabel = 'Comparison position',
    beforeLabel,
    afterLabel,
    valueText = (v: number) => `${v}% ${beforeLabel ?? 'before'}`,
    onCommit,
    class: className,
    ...rest
  }: Props = $props();

  const context = getComponentsContext();
  const dir = $derived(dirProp ?? readingDirection(context));

  const position = $derived(Math.min(100, Math.max(0, value)));

  /** Hides the trailing part of the leading layer: its right side in LTR, its left in RTL. */
  const clip = $derived(
    dir === 'rtl' ? `inset(0 0 0 ${100 - position}%)` : `inset(0 ${100 - position}% 0 0)`,
  );

  const layer = 'grid-area: 1 / 1; min-width: 0;';

  function commit(next: number): void {
    onCommit?.(next);
  }
</script>

<div
  role="group"
  {dir}
  {...rest}
  class={['overflow-hidden rounded-box', className]}
  style:display="grid"
  style:position="relative"
>
  <div style={layer}>{@render after()}</div>
  <div style={layer} style:clip-path={clip}>{@render before()}</div>
  {#if beforeLabel !== undefined}
    <span class="badge badge-neutral pointer-events-none absolute start-2 top-2">
      {beforeLabel}
    </span>
  {/if}
  {#if afterLabel !== undefined}
    <span class="badge badge-neutral pointer-events-none absolute end-2 top-2">{afterLabel}</span>
  {/if}
  <SliderBase
    values={[position]}
    onValues={([next = position]) => (value = next)}
    onCommit={([next = position]) => commit(next)}
    min={0}
    max={100}
    {step}
    {dir}
    orientation="horizontal"
    class="cursor-ew-resize touch-none select-none"
    style="position: absolute; inset: 0;"
  >
    {#snippet thumb({ props })}
      <span
        {...props}
        aria-label={sliderLabel}
        aria-valuetext={valueText(position)}
        class="group flex w-10 items-center justify-center outline-none"
        style="{props['style']} top: 0; bottom: 0; height: 100%;"
      >
        <span
          aria-hidden="true"
          class="bg-base-100 absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 shadow"
        ></span>
        <span
          aria-hidden="true"
          class="btn btn-circle btn-sm group-focus-visible:outline-primary pointer-events-none relative group-focus-visible:outline-2 group-focus-visible:outline-offset-2"
        >
          ⇔
        </span>
      </span>
    {/snippet}
  </SliderBase>
</div>
