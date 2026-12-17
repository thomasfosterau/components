<!-- @component
A score out of N as stars: a slider that binds a number (optionally in half steps) and posts under `name`, or, with `readonly`, a static display named "4.5 out of 5".
-->
<!--
  Rating — one component, two branches.

  Input (the default): a `role="slider"` root — one Tab stop, with the stars
  hidden from the accessibility tree — so there is no "radio button 4 of 5"
  with no context. There is no APG rating pattern; this follows the slider
  one: `aria-valuenow` / `min` / `max`, `aria-valuetext` (from
  `formatValue`), `aria-disabled`, a hidden input under
  `name`, the arrow / Home / End / Page keys (`rating-keys.ts`; ← / → follow
  `DirectionProvider`), digit keys (with `allowHalf`, "3" then ".5" gives
  3.5), and half-step pointer handling.

  Naming: a `<label for>` cannot name a `div`, so inside a `FormField` the
  root takes `aria-labelledby={labelId}` (`FieldControl.labelId`) and
  `FormField` forwards a label click to it. Outside one, `label` becomes the
  root's `aria-label`.

  Clearing: a press on the first star while the value already equals what
  it would set clears the value to 0 (pointer only; Home also gives 0).

  Read-only display (`readonly`): plain markup with no slider —
  `role="img"` with `aria-label={formatValue(value, max)}`, every star
  `aria-hidden`, nothing focusable, nothing posted. It rounds to the nearest
  half star whatever `allowHalf` says, because a display usually shows an
  average ("4.5 out of 5"). The label still says the exact value.

  Styling: daisyUI's `rating-*` size classes set `--size`; each star is two
  `mask mask-star-2` halves (`mask-half-1` / `mask-half-2`, which flip in
  RTL), filled in the tone's background or left at `bg-base-content/20`.
  daisyUI's `rating` class itself is not used: its `.rating *` rules style
  every descendant, which fights the item wrappers.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { getComponentsContext, readingDirection } from '../context.svelte.ts';
  import { chain } from '../ui/chain.ts';
  import { backgroundTone, type Size, type Tone } from '../ui/tones.ts';
  import { ratingSize } from './field-types.ts';
  import RatingStar from './RatingStar.svelte';
  import { ratingAtPointer, ratingKeyValue, typedRating } from './rating-keys.ts';

  /** How much of one star is filled. */
  type StarState = 'active' | 'partial' | 'inactive';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'dir'> {
    /**
     * The score. Bindable.
     * @defaultValue `0`
     */
    value?: number | undefined;
    /**
     * Number of stars.
     * @defaultValue `5`
     */
    max?: number | undefined;
    /**
     * Allow half-star values.
     * @defaultValue `false`
     */
    allowHalf?: boolean | undefined;
    /**
     * Render a static, unfocusable display instead of an input.
     * @defaultValue `false`
     */
    readonly?: boolean | undefined;
    /**
     * Preview the hovered value before it is chosen.
     * @defaultValue `true`
     */
    hoverPreview?: boolean | undefined;
    /**
     * The spoken value (the input's `aria-valuetext`); also the display's accessible name.
     * @defaultValue `(value, max) => \`${value} out of ${max}\``
     */
    formatValue?: ((value: number, max: number) => string) | undefined;
    /** Posts the value under this name (input only). */
    name?: string | undefined;
    /**
     * Blocks keys and clicks, and posts nothing.
     * @defaultValue `false`
     */
    disabled?: boolean | undefined;
    /**
     * Colour of the filled stars.
     * @defaultValue `'warning'`
     */
    tone?: Tone | undefined;
    /**
     * daisyUI `rating` size step.
     * @defaultValue `'md'`
     */
    size?: Size | undefined;
    /** Replace the star glyph (a heart, a leaf); receives how much of it is filled. It is rendered inside an `aria-hidden` wrapper. */
    item?: Snippet<[{ state: StarState }]> | undefined;
    /**
     * Accessible name, for a rating outside a `FormField`; ignored when `labelId` is set.
     * @defaultValue `'Rating'`
     */
    label?: string | undefined;
    /** `FieldControl`: the root's `id`. Minted when omitted. */
    id?: string | undefined;
    /** `FieldControl`: the visible label's id; the root is `aria-labelledby` it. */
    labelId?: string | undefined;
    /**
     * `FieldControl`: space-separated ids for `aria-describedby`.
     * @defaultValue `''`
     */
    describedBy?: string | undefined;
    /**
     * `FieldControl`: the field is in error — sets `aria-invalid` and an error outline.
     * @defaultValue `false`
     */
    invalid?: boolean | undefined;
    /**
     * `FieldControl`: the hidden input's `required`. ARIA gives a slider no required state.
     * @defaultValue `false`
     */
    required?: boolean | undefined;
  }

  let {
    value = $bindable(0),
    max = 5,
    allowHalf = false,
    readonly = false,
    hoverPreview = true,
    formatValue = (score: number, outOf: number) => `${score} out of ${outOf}`,
    name,
    disabled = false,
    tone = 'warning',
    size = 'md',
    item,
    label = 'Rating',
    id: idProp,
    labelId,
    describedBy = '',
    invalid = false,
    required = false,
    class: className,
    ...rest
  }: Props = $props();

  const uid = $props.id();
  const id = $derived(idProp ?? uid);
  const fill = $derived(backgroundTone[tone]);
  const components = getComponentsContext();
  let root = $state<HTMLDivElement>();
  /** The pointer's preview value, shown in place of `value` while it hovers. */
  let hovered = $state<number | undefined>();
  /** Digits typed so far, for "3" then ".5"; cleared after a second. */
  let typed = '';
  let typedTimer: ReturnType<typeof setTimeout> | undefined;

  const statesFor = (shown: number, halves: boolean): readonly StarState[] =>
    Array.from({ length: max }, (_, index): StarState => {
      if (shown >= index + 1) return 'active';
      return halves && shown >= index + 0.5 ? 'partial' : 'inactive';
    });
  const inputStates = $derived(statesFor(hovered ?? value, allowHalf));

  const set = (next: number): void => {
    if (disabled) return;
    value = Math.min(max, Math.max(0, next));
  };

  const remember = (sequence: string): void => {
    typed = sequence;
    clearTimeout(typedTimer);
    typedTimer = sequence === '' ? undefined : setTimeout(() => (typed = ''), 1000);
  };

  const onkeydown = (event: KeyboardEvent): void => {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const dir = readingDirection(components, root);
    const next = ratingKeyValue(event.key, { value, max, allowHalf, dir });
    if (next !== undefined) {
      event.preventDefault();
      remember('');
      hovered = undefined;
      set(next);
      return;
    }
    const entry = typedRating(typed, event.key, { max, allowHalf });
    if (entry === undefined) return;
    event.preventDefault();
    if (entry.value !== undefined) set(entry.value);
    remember(entry.sequence);
  };

  /** The value a pointer event over star `index` points at. */
  const pointed = (index: number, event: MouseEvent & { currentTarget: HTMLElement }): number => {
    const rect = event.currentTarget.getBoundingClientRect();
    const across = rect.width === 0 ? 1 : (event.clientX - rect.left) / rect.width;
    const position = readingDirection(components, root) === 'rtl' ? 1 - across : across;
    return ratingAtPointer(index, position, allowHalf);
  };

  const pick = (index: number, event: MouseEvent & { currentTarget: HTMLElement }): void => {
    if (disabled) return;
    const next = pointed(index, event);
    // A press on the first star at the current value clears it.
    set(index === 0 && next === value ? 0 : next);
    root?.focus();
  };

  const preview = (index: number, event: PointerEvent & { currentTarget: HTMLElement }): void => {
    if (disabled || !hoverPreview || event.pointerType === 'touch') return;
    hovered = pointed(index, event);
  };

  /** The slider root's attributes. */
  const sliderProps = $derived({
    id,
    'aria-valuenow': value,
    'aria-valuemin': 0,
    'aria-valuemax': max,
    'aria-valuetext': formatValue(value, max),
    'aria-orientation': 'horizontal',
    'aria-disabled': disabled ? 'true' : undefined,
    'aria-label': labelId === undefined ? label : undefined,
    'aria-labelledby': labelId,
    'aria-describedby': describedBy === '' ? undefined : describedBy,
    'aria-invalid': invalid ? 'true' : undefined,
    'data-disabled': disabled ? '' : undefined,
    class: [
      'inline-flex rounded-field align-middle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-[disabled]:opacity-50',
      invalid && 'outline-2 outline-offset-2 outline-error',
      ratingSize[size],
      className,
    ],
  } as const);
  const itemCursor = $derived(disabled ? 'cursor-not-allowed' : 'cursor-pointer');

  /** The display's stars: the value rounded to the nearest half. */
  const displayStates = $derived(statesFor(Math.round(value * 2) / 2, true));
</script>

{#if readonly}
  <div
    {...rest}
    {id}
    role="img"
    aria-label={formatValue(value, max)}
    class={['inline-flex align-middle', ratingSize[size], className]}
  >
    {#each displayStates as state, index (index)}
      <RatingStar {state} {fill} {item} />
    {/each}
  </div>
{:else}
  <div
    {...rest}
    {...sliderProps}
    bind:this={root}
    role="slider"
    tabindex={disabled ? -1 : 0}
    onkeydown={chain(rest.onkeydown, onkeydown)}
    onpointerleave={chain(rest.onpointerleave, () => (hovered = undefined))}
  >
    {#each inputStates as state, index (index)}
      <!-- The slider owns the keys; a star is only a pointer target. -->
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <span
        role="presentation"
        data-rating-item=""
        data-value={index + 1}
        data-state={state}
        onclick={(event) => pick(index, event)}
        onpointermove={(event) => preview(index, event)}
        class={itemCursor}
      >
        <RatingStar {state} {fill} {item} />
      </span>
    {/each}
    {#if name !== undefined}
      <input type="hidden" {name} {value} {disabled} {required} />
    {/if}
  </div>
{/if}
