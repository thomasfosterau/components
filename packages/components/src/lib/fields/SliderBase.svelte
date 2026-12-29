<!-- @component
The pointer and keyboard engine under `Slider`, `ColorEditor`'s channel sliders and `ImageCompare`; internal, not exported.
-->
<!--
  SliderBase — a track that owns its thumbs' values, keys and drag; the
  caller draws the track and each thumb through snippets, spreading the
  `props` it is handed onto the thumb element.

  Each thumb is `role="slider"` with `aria-valuenow/min/max` and
  `aria-orientation`, and takes the keys `slider-core.ts` maps (arrows,
  Shift+arrow, Page Up / Page Down, Home / End; ← / → mirrored on a
  horizontal track in RTL). A press anywhere on the track picks up the
  nearest thumb, moves it there and drags it with pointer capture; the
  thumb is focused and carries `data-active` while it moves. In range mode
  `settleThumbs` keeps the thumbs in order and `gap` apart: a dragged thumb
  `swap`s past its neighbour (handing over focus) when `collision` says so,
  a key never swaps. `onCommit` fires once per key press or pointer-up.

  Positions are inline styles, so the engine works without Tailwind. With
  `thumbSize` (a CSS length) a thumb stays inside the track at both ends;
  without it, its centre sits exactly on the value.
-->
<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import type { Direction } from '../context.svelte.ts';
  import { keyValue, nearestThumb, percentOf, valueAt } from './slider-core.ts';
  import { settleThumbs, type SliderScale, type ThumbCollision } from './slider-keys.ts';

  /** What a thumb snippet gets: its index, value and the attributes to spread on it. */
  export interface ThumbRender {
    readonly index: number;
    readonly value: number;
    readonly props: Record<string, unknown>;
  }

  interface Props {
    /** One value per thumb. */
    values: readonly number[];
    /** Called with the settled values whenever a thumb moves. */
    onValues: (next: readonly number[]) => void;
    /** Called once per finished interaction with the values it settled on. */
    onCommit?: ((values: readonly number[]) => void) | undefined;
    min: number;
    max: number;
    step: number | readonly number[];
    orientation: 'horizontal' | 'vertical';
    dir: Direction;
    disabled?: boolean | undefined;
    largeStep?: number | undefined;
    /** Range mode: what a dragged thumb does at its neighbour. */
    collision?: ThumbCollision | undefined;
    /** Range mode: the least distance between neighbours, in scale units. */
    gap?: number | undefined;
    /** The thumb's size along the track; set, a thumb stays inside the track. */
    thumbSize?: string | undefined;
    /** Classes on the track element. */
    class?: ClassValue | undefined;
    /** Inline style on the track element. */
    style?: string | undefined;
    /** The track's own drawing (rail, fill, ticks), given each thumb's position in percent. */
    track?: Snippet<[{ percents: readonly number[] }]> | undefined;
    /** One thumb. */
    thumb: Snippet<[ThumbRender]>;
  }

  let {
    values,
    onValues,
    onCommit,
    min,
    max,
    step,
    orientation,
    dir,
    disabled = false,
    largeStep,
    collision = 'swap',
    gap = 0,
    thumbSize,
    class: className,
    style,
    track,
    thumb,
  }: Props = $props();

  const scale = $derived<SliderScale>({ min, max, step });
  const vertical = $derived(orientation === 'vertical');
  const percents = $derived(values.map((value) => percentOf(value, scale)));
  let root = $state<HTMLElement>();
  /** The thumb a pointer is dragging, or `-1`. */
  let active = $state(-1);

  function focusThumb(index: number): void {
    root?.querySelectorAll<HTMLElement>('[data-slider-thumb]')[index]?.focus();
  }

  /** Settle `next` against the current values and report it if it changed. */
  function write(next: readonly number[], how: ThumbCollision): readonly number[] {
    const settled = values.length > 1 ? settleThumbs(values, next, gap, scale, how) : next;
    if (settled.some((value, index) => value !== values[index])) onValues(settled);
    return settled;
  }

  /** Move thumb `index` to `value` from the pointer, swapping past a neighbour when allowed. */
  function drag(index: number, value: number): void {
    const next = values.map((entry, at) => (at === index ? value : entry));
    if (values.length < 2 || collision !== 'swap') {
      write(next, collision);
      return;
    }
    const others = values.filter((_, at) => at !== index);
    const landing = others.filter((other) => other < value).length;
    const settled = write(
      next.toSorted((a, b) => a - b),
      'swap',
    );
    if (landing !== index && settled[landing] === value) {
      active = landing;
      void tick().then(() => focusThumb(landing));
    }
  }

  function pointerValue(event: PointerEvent): number {
    const rect = (root ?? (event.currentTarget as HTMLElement)).getBoundingClientRect();
    const fraction = vertical
      ? rect.height === 0
        ? 0
        : (rect.bottom - event.clientY) / rect.height
      : rect.width === 0
        ? 0
        : (event.clientX - rect.left) / rect.width;
    return valueAt(Math.min(1, Math.max(0, fraction)), scale, { vertical, dir });
  }

  function onpointerdown(event: PointerEvent): void {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    root?.setPointerCapture(event.pointerId);
    const value = pointerValue(event);
    active = nearestThumb(values, value);
    focusThumb(active);
    drag(active, value);
  }

  function onpointermove(event: PointerEvent): void {
    if (active >= 0) drag(active, pointerValue(event));
  }

  function onpointerup(event: PointerEvent): void {
    if (active < 0) return;
    active = -1;
    if (root?.hasPointerCapture(event.pointerId)) root.releasePointerCapture(event.pointerId);
    onCommit?.(values);
  }

  function onkeydown(event: KeyboardEvent, index: number): void {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const current = values[index] ?? min;
    const mirrored = !vertical && dir === 'rtl';
    const target = keyValue(event, current, scale, { mirrored, largeStep });
    if (target === undefined) return;
    event.preventDefault();
    const next = values.map((entry, at) => (at === index ? target : entry));
    // A key never swaps thumbs: it stops at the neighbour unless they push.
    const settled = write(next, collision === 'push' ? 'push' : 'none');
    onCommit?.(settled);
  }

  /** The thumb's place on the track, as inline style. */
  function place(percent: number): string {
    const side = vertical ? 'bottom' : dir === 'rtl' ? 'right' : 'left';
    const shift = vertical ? '0 50%' : dir === 'rtl' ? '50% 0' : '-50% 0';
    const offset =
      thumbSize === undefined
        ? `${percent}%`
        : `calc(${percent}% + ${0.5 - percent / 100} * ${thumbSize})`;
    return `position: absolute; ${side}: ${offset}; translate: ${shift};`;
  }

  function thumbProps(index: number, value: number): Record<string, unknown> {
    return {
      role: 'slider',
      tabindex: disabled ? -1 : 0,
      'aria-valuenow': value,
      'aria-valuemin': min,
      'aria-valuemax': max,
      'aria-orientation': orientation,
      'aria-disabled': disabled ? 'true' : undefined,
      'data-slider-thumb': '',
      'data-active': active === index ? '' : undefined,
      'data-disabled': disabled ? '' : undefined,
      style: place(percents[index] ?? 0),
      onkeydown: (event: KeyboardEvent) => onkeydown(event, index),
    };
  }
</script>

<!-- Keys live on the thumbs; the track only takes the pointer. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<span
  bind:this={root}
  data-orientation={orientation}
  data-disabled={disabled ? '' : undefined}
  {onpointerdown}
  {onpointermove}
  {onpointerup}
  onpointercancel={onpointerup}
  class={className}
  style="position: relative; {style ?? ''}"
>
  {@render track?.({ percents })}
  {#each values as value, index (index)}
    {@render thumb({ index, value, props: thumbProps(index, value) })}
  {/each}
</span>
