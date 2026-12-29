<!-- @component
One colour from a palette of named swatches, on native radios: a tag's colour, a bed's map colour.
-->
<!--
  Each swatch is a native radio drawn with `appearance: none`, under a
  `role="radiogroup"`; `radio-keys.ts` gives the single tab stop and
  arrow-key selection with wrap-around, and `name` posts the value. Each
  swatch is named by its `label`, never its hex, so colour is never the only
  cue.

  The swatches are filled with the caller's colours through inline
  `background-color`: that is data, not theme. A value is used only when it
  is a colour (`safeCssColor`), so it can't add other declarations; anything
  else leaves the swatch unfilled. The chrome (rings, focus outline) uses
  semantic tokens. The selected swatch's check is drawn in `contrast-color()`
  of the swatch, black or white, and the swatch also gets a ring so the state
  survives a swatch close to the background.

  Named by `aria-labelledby={labelId}` inside a `FormField`; outside one,
  pass `label`, which becomes the group's `aria-label`.
-->
<script lang="ts" module>
  /** One preset colour. */
  export interface ColorSwatch {
    /** A CSS colour: hex, `rgb()`, `hsl()`, `oklch()` or any other value `background-color` takes; anything else leaves the swatch unfilled. */
    readonly value: string;
    /** Accessible name, e.g. "Leaf green". */
    readonly label: string;
  }
</script>

<script lang="ts">
  import { Check } from '@lucide/svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { getComponentsContext, readingDirection } from '../context.svelte.ts';
  import { chain } from '../ui/chain.ts';
  import { safeCssColor } from './color.ts';
  import type { FieldSize } from './field-types.ts';
  import { moveRadioFocus, radioTabStop } from './radio-keys.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'dir'> {
    /** The preset colours, in order. */
    swatches: readonly ColorSwatch[];
    /**
     * The chosen swatch's `value`; empty string when nothing is chosen. Bindable.
     * @defaultValue `''`
     */
    value?: string | undefined;
    /** Fired when the reader picks a swatch. */
    onValueChange?: ((value: string) => void) | undefined;
    /** Posts the value under this name. */
    name?: string | undefined;
    /**
     * Disables every swatch.
     * @defaultValue `false`
     */
    disabled?: boolean | undefined;
    /**
     * Swatch size step.
     * @defaultValue `'md'`
     */
    size?: FieldSize | undefined;
    /** Accessible name, for a group outside a `FormField`; ignored when `labelId` is set. */
    label?: string | undefined;
    /** `FieldControl`: the group's `id`. */
    id?: string | undefined;
    /** `FieldControl`: the visible label's id; the group is `aria-labelledby` it. */
    labelId?: string | undefined;
    /**
     * `FieldControl`: space-separated ids for `aria-describedby`.
     * @defaultValue `''`
     */
    describedBy?: string | undefined;
    /**
     * `FieldControl`: the field is in error — sets `aria-invalid`.
     * @defaultValue `false`
     */
    invalid?: boolean | undefined;
    /**
     * `FieldControl`: a swatch must be chosen.
     * @defaultValue `false`
     */
    required?: boolean | undefined;
  }

  let {
    swatches,
    value = $bindable(''),
    onValueChange,
    name,
    disabled = false,
    size = 'md',
    label,
    id,
    labelId,
    describedBy = '',
    invalid = false,
    required = false,
    class: className,
    ...rest
  }: Props = $props();

  const swatchSize: Record<FieldSize, string> = {
    xs: 'size-5',
    sm: 'size-6',
    md: 'size-8',
    lg: 'size-10',
  };

  const checkSize: Record<FieldSize, string> = {
    xs: 'size-3',
    sm: 'size-3.5',
    md: 'size-4',
    lg: 'size-5',
  };

  const components = getComponentsContext();
  let group = $state<HTMLDivElement>();
  const tabStop = $derived(radioTabStop(swatches, value));

  const pick = (next: string): void => {
    if (next === value) return;
    value = next;
    onValueChange?.(next);
  };

  /** Each swatch with its fill (only when it is a colour), its check's ink and whether it is chosen. */
  const rendered = $derived(
    swatches.map((swatch) => {
      const fill = safeCssColor(swatch.value);
      const ink = fill === undefined ? undefined : `contrast-color(${fill})`;
      const { value: own, label: swatchLabel } = swatch;
      return {
        value: own,
        label: swatchLabel,
        fill,
        ink,
        checked: own === value,
        tabindex: own === tabStop ? 0 : -1,
      };
    }),
  );
  const swatchClass = $derived([
    'rounded-field cursor-pointer appearance-none border border-base-content/20',
    'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary',
    'checked:ring-2 checked:ring-base-content checked:ring-offset-2 checked:ring-offset-base-100',
    'disabled:cursor-not-allowed disabled:opacity-50',
    // The fill is the value, so forced colours must not repaint it; system colours draw its edge and states.
    'forced-color-adjust-none forced-colors:border-[CanvasText] forced-colors:focus-visible:outline-[Highlight]',
    'forced-colors:checked:border-2 forced-colors:checked:border-[Highlight]',
    swatchSize[size],
  ]);
  const postsRequired = $derived(required && name !== undefined);

  const onkeydown = (event: KeyboardEvent): void => {
    const next = moveRadioFocus(event, group, readingDirection(components, group));
    if (next !== undefined) pick(next.value);
  };
</script>

<div
  {...rest}
  bind:this={group}
  role="radiogroup"
  {id}
  aria-orientation="horizontal"
  aria-labelledby={labelId}
  aria-label={labelId === undefined ? label : undefined}
  aria-describedby={describedBy === '' ? undefined : describedBy}
  aria-invalid={invalid ? 'true' : undefined}
  aria-required={required ? 'true' : undefined}
  data-orientation="horizontal"
  onkeydown={chain(rest.onkeydown, onkeydown)}
  class={['flex flex-wrap gap-2', className]}
>
  {#each rendered as swatch (swatch.value)}
    <span class="relative grid place-items-center" style:color={swatch.ink}>
      <input
        type="radio"
        {name}
        value={swatch.value}
        checked={swatch.checked}
        {disabled}
        required={postsRequired}
        tabindex={swatch.tabindex}
        aria-label={swatch.label}
        title={swatch.label}
        style:background-color={swatch.fill}
        onchange={() => pick(swatch.value)}
        class={swatchClass}
      />
      {#if swatch.checked}
        <Check
          class={['pointer-events-none absolute forced-color-adjust-none', checkSize[size]]}
          strokeWidth={3}
          aria-hidden="true"
        />
      {/if}
    </span>
  {/each}
</div>
