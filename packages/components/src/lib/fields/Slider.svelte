<!-- @component
A number, or a `[low, high]` range, picked from a bounded, stepped scale by dragging or with the arrow keys.
-->
<!--
  Slider — one component, two modes. `type="single"` binds a `number`;
  `type="multiple"` binds a `number[]` with one thumb per entry. Built on
  the internal `SliderBase` (pointer drag, the keys, thumb collisions) and
  wired through the `FieldControl` contract like every other control in
  `fields/`.

  Why not `TextInput type="range"` or daisyUI's `range` on a native input: a
  native range has one thumb, no ticks and no consistent value readout, and
  the keyboard model across two thumbs needs one. The daisyUI `range` CLASSES are still the colour and size
  vocabulary: `rangeTone` sets `color` (the fill, read as `currentColor`) and
  `--range-thumb` (the thumb face), and `rangeSize` sets `--range-thumb-size`,
  which the thumb and the track are sized from. The `range` class itself is
  not used — it styles a native input's pseudo-elements.

  ARIA contract (APG slider and multi-thumb slider): every thumb is
  `role="slider"` with `aria-valuemin/max/now` and `aria-orientation` from
  `SliderBase`, which also takes Page Up / Page Down and Shift+arrow (a
  page is `largeStep`, else a tenth of the scale, at least one step). This
  file adds `aria-valuetext` from `formatValue`, the accessible name,
  `aria-describedby` / `aria-invalid` from `FieldControl`, and one hidden
  `<input>` per thumb under `name`, so a plain form posts the value.

  Naming: a `<label for>` cannot name a `role="slider"` span, so the `id` goes
  on the first thumb (the second is `${id}-1`) and the name comes from
  `aria-labelledby={labelId}` — the visible label's id, which `FormField`
  hands its control as `FieldControl.labelId`. In range mode each
  thumb is labelled by the label AND itself (`aria-labelledby="label thumb"`
  with `aria-label` = its `thumbLabels` entry), so the second thumb reads
  "Hours of sun Maximum". Outside a `FormField`, pass `label` instead; it
  becomes the thumbs' `aria-label`.

  The visible readout is `aria-hidden`: the same text is each thumb's
  `aria-valuetext`, and announcing it twice would be noise.

  Every thumb reports the slider's global `aria-valuemin` / `aria-valuemax`,
  as before. Thumbs never end up out of order: `SliderBase` settles every
  move through `settleThumbs`, which also keeps `minStepsBetweenValues`
  apart.

  `required` is accepted so `{...control}` spreads cleanly, but a slider
  always has a value, so it changes nothing.
-->
<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import { getComponentsContext, readingDirection } from '../context.svelte.ts';
  import { rangeTone, type Tone } from '../ui/tones.ts';
  import { rangeSize, type FieldSize } from './field-types.ts';
  import SliderBase from './SliderBase.svelte';
  import { percentOf } from './slider-core.ts';
  import type { ThumbCollision } from './slider-keys.ts';
  import { numberFormat } from '../formatting/intl-cache.ts';

  interface SliderBaseProps extends Omit<
    HTMLAttributes<HTMLSpanElement>,
    'dir' | 'onchange' | 'children'
  > {
    /**
     * The lowest value.
     * @defaultValue `0`
     */
    min?: number | undefined;
    /**
     * The highest value.
     * @defaultValue `100`
     */
    max?: number | undefined;
    /**
     * Increment between values; an array gives explicit snap points.
     * @defaultValue `1`
     */
    step?: number | readonly number[] | undefined;
    /**
     * Track direction.
     * @defaultValue `'horizontal'`
     */
    orientation?: 'horizontal' | 'vertical' | undefined;
    /**
     * Draw a tick per step.
     * @defaultValue `false`
     */
    ticks?: boolean | undefined;
    /** Format a value for each thumb's `aria-valuetext` and the visible readout, e.g. `(v) => \`${v} cm\``. Falls back to `Intl.NumberFormat(locales)`. */
    formatValue?: ((value: number) => string) | undefined;
    /** BCP 47 locale(s) for the default formatter; falls back to the context's `locale()`. */
    locales?: string | readonly string[] | undefined;
    /**
     * Show the formatted value(s) beside the track.
     * @defaultValue `true`
     */
    showValue?: boolean | undefined;
    /**
     * Accessible name of each thumb in range mode, in order.
     * @defaultValue `['Minimum', 'Maximum']`
     */
    thumbLabels?: readonly string[] | undefined;
    /**
     * How far Shift+arrow, Page Up and Page Down move, in the scale's units.
     * Omitted, a tenth of the scale in whole steps.
     */
    largeStep?: number | undefined;
    /**
     * Range mode: the fewest steps kept between neighbouring thumbs. Only for
     * a numeric `step`.
     * @defaultValue `0`
     */
    minStepsBetweenValues?: number | undefined;
    /**
     * Range mode: what a thumb moved into another does. `swap` crosses and
     * hands focus to the other thumb, `push` moves it along, `none` stops.
     * @defaultValue `'swap'`
     */
    thumbCollisionBehavior?: ThumbCollision | undefined;
    /** Fired once per finished interaction (pointer-up, or a key press), for work that should not run per pixel. */
    onCommit?: ((value: number | readonly number[]) => void) | undefined;
    /** Posts the value under this name: one hidden input per thumb. */
    name?: string | undefined;
    /**
     * Disables every thumb (and the hidden inputs, so nothing posts).
     * @defaultValue `false`
     */
    disabled?: boolean | undefined;
    /**
     * daisyUI tone of the fill and thumbs; `invalid` overrides it with `error`.
     * @defaultValue `'primary'`
     */
    tone?: Tone | undefined;
    /**
     * daisyUI size step (the thumb diameter; the track is half of it).
     * @defaultValue `'md'`
     */
    size?: FieldSize | undefined;
    /** Accessible name, for a slider outside a `FormField`; ignored when `labelId` is set. */
    label?: string | undefined;
    /** `FieldControl`: the first thumb's `id` (the others are `${id}-1`, …). Minted when omitted. */
    id?: string | undefined;
    /** `FieldControl`: the visible label's id; every thumb is `aria-labelledby` it. */
    labelId?: string | undefined;
    /**
     * `FieldControl`: space-separated ids for each thumb's `aria-describedby`.
     * @defaultValue `''`
     */
    describedBy?: string | undefined;
    /**
     * `FieldControl`: the field is in error — sets `aria-invalid` and the `error` tone.
     * @defaultValue `false`
     */
    invalid?: boolean | undefined;
    /** `FieldControl`: accepted for the spread; a slider always has a value, so it has no effect. */
    required?: boolean | undefined;
  }

  type Props =
    | (SliderBaseProps & {
        /**
         * One thumb, binding a `number`.
         * @defaultValue `'single'`
         */
        type?: 'single' | undefined;
        /** The value. Bindable; defaults to `min`. */
        value?: number | undefined;
      })
    | (SliderBaseProps & {
        /** One thumb per entry of `value`, binding a `number[]`. */
        type: 'multiple';
        /** The values, low to high. Bindable; defaults to `[min, max]`. */
        value?: number[] | undefined;
      });

  const context = getComponentsContext();

  let {
    type = 'single',
    value = $bindable(),
    min = 0,
    max = 100,
    step = 1,
    orientation = 'horizontal',
    ticks = false,
    formatValue,
    locales = context.locale(),
    showValue = true,
    thumbLabels = ['Minimum', 'Maximum'],
    largeStep,
    minStepsBetweenValues = 0,
    thumbCollisionBehavior = 'swap',
    onCommit,
    name,
    disabled = false,
    tone = 'primary',
    size = 'md',
    label,
    id: idProp,
    labelId,
    describedBy = '',
    invalid = false,
    required: _required = false,
    class: className,
    ...rest
  }: Props = $props();

  const uid = $props.id();
  const id = $derived(idProp ?? uid);
  const multiple = $derived(type === 'multiple');
  const vertical = $derived(orientation === 'vertical');

  /** The bound value, normalised to one entry per thumb. */
  const values = $derived.by((): readonly number[] => {
    if (multiple) return Array.isArray(value) ? value : [min, max];
    return [typeof value === 'number' ? value : min];
  });

  const readoutFormat = $derived(numberFormat(locales));
  const format = $derived(formatValue ?? ((n: number) => readoutFormat.format(n)));
  const readout = $derived(values.map((n) => format(n)).join(' – '));

  const scale = $derived({ min, max, step });
  const gap = $derived(typeof step === 'number' ? minStepsBetweenValues * step : 0);

  /** One tick per step, or per snap point, as a percent along the track. */
  const tickPercents = $derived.by((): readonly number[] => {
    if (!ticks) return [];
    if (typeof step !== 'number') return step.map((point) => percentOf(point, scale));
    const count = step > 0 ? Math.floor((max - min) / step) : 0;
    return Array.from({ length: count + 1 }, (_, index) => percentOf(min + index * step, scale));
  });

  function thumbId(index: number): string {
    return index === 0 ? id : `${id}-${index}`;
  }

  function thumbLabel(index: number): string {
    return thumbLabels[index] ?? `${index + 1}`;
  }

  function ariaLabel(index: number): string | undefined {
    if (labelId !== undefined) return multiple ? thumbLabel(index) : undefined;
    if (!multiple) return label;
    return label === undefined ? thumbLabel(index) : `${label} ${thumbLabel(index)}`;
  }

  function ariaLabelledBy(index: number): string | undefined {
    if (labelId === undefined) return undefined;
    return multiple ? `${labelId} ${thumbId(index)}` : labelId;
  }

  function setValues(next: readonly number[]): void {
    value = multiple ? [...next] : (next[0] ?? min);
  }

  function commit(next: readonly number[]): void {
    onCommit?.(multiple ? [...next] : (next[0] ?? min));
  }

  /** The fill between the lowest thumb (or the start) and the highest, in screen terms. */
  function fillStyle(percents: readonly number[]): string {
    const from = multiple ? (percents[0] ?? 0) : 0;
    const to = percents.at(-1) ?? 0;
    if (vertical)
      return `position: absolute; left: 0; right: 0; bottom: ${from}%; top: ${100 - to}%;`;
    const start = readingDirection(context) === 'rtl' ? 'right' : 'left';
    const end = start === 'left' ? 'right' : 'left';
    return `position: absolute; top: 0; bottom: 0; ${start}: ${from}%; ${end}: ${100 - to}%;`;
  }

  function tickStyle(percent: number): string {
    if (vertical) return `position: absolute; bottom: ${percent}%; translate: 0 50%;`;
    const side = readingDirection(context) === 'rtl' ? 'right' : 'left';
    return `position: absolute; ${side}: ${percent}%; translate: ${side === 'left' ? '-50%' : '50%'} 0;`;
  }
</script>

<span
  {...rest}
  class={[
    'inline-flex items-center gap-3',
    vertical ? 'h-48 flex-col' : 'w-full',
    rangeTone[invalid ? 'error' : tone],
    rangeSize[size],
    className,
  ]}
>
  <SliderBase
    {values}
    onValues={setValues}
    onCommit={commit}
    {min}
    {max}
    {step}
    {orientation}
    dir={readingDirection(context)}
    {disabled}
    {largeStep}
    collision={thumbCollisionBehavior}
    {gap}
    thumbSize="var(--range-thumb-size)"
    class={[
      'relative flex touch-none items-center select-none data-[disabled]:opacity-30',
      vertical ? 'h-full w-(--range-thumb-size) flex-col' : 'h-(--range-thumb-size) w-full',
    ]}
  >
    {#snippet track({ percents })}
      <span
        class={[
          'relative grow overflow-hidden rounded-full bg-base-300 forced-colors:border',
          vertical
            ? 'h-full w-[calc(var(--range-thumb-size)*0.5)]'
            : 'h-[calc(var(--range-thumb-size)*0.5)] w-full',
        ]}
      >
        <span class="bg-current forced-colors:bg-[Highlight]" style={fillStyle(percents)}></span>
      </span>
      {#each tickPercents as percent, index (index)}
        <span
          aria-hidden="true"
          class="bg-base-content/30 size-1 rounded-full forced-colors:bg-[CanvasText]"
          style={tickStyle(percent)}
        ></span>
      {/each}
    {/snippet}
    {#snippet thumb({ index, value: entry, props })}
      <span
        {...props}
        id={thumbId(index)}
        aria-label={ariaLabel(index)}
        aria-labelledby={ariaLabelledBy(index)}
        aria-valuetext={format(entry)}
        aria-describedby={describedBy === '' ? undefined : describedBy}
        aria-invalid={invalid ? 'true' : undefined}
        class="size-(--range-thumb-size) cursor-grab rounded-full border-4 border-current bg-(--range-thumb) shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current data-[active]:cursor-grabbing data-[disabled]:cursor-not-allowed"
      ></span>
    {/snippet}
  </SliderBase>
  {#if showValue}
    <span aria-hidden="true" class="text-base-content text-sm whitespace-nowrap tabular-nums">
      {readout}
    </span>
  {/if}
  {#if name !== undefined}
    {#each values as entry, index (index)}
      <input type="hidden" {name} value={entry} {disabled} />
    {/each}
  {/if}
</span>
