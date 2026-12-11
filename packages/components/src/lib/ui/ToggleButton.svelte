<!-- @component
A button that stays pressed (`aria-pressed`).
-->
<!--
  ToggleButton — "Bold", "Show frost dates", "Mute", "Favourite": a button
  whose state persists between presses. Not a `fields/Toggle` (a switch: a
  setting that takes effect, `role="switch"`), not a `Checkbox` (a form
  value).

  ARIA contract: a native `<button aria-pressed>`, so Space / Enter both
  toggle.
  The accessible name never changes with state: "Mute" stays "Mute" when
  pressed, because the state is `aria-pressed`'s job. An icon-only button
  must have a `label` (the types enforce it), read as visually hidden text;
  `tooltip` opts in to showing it on hover and focus. `data-state="on" |
  "off"` is a supported styling hook. Pressed is not colour alone: it is a
  fill plus `btn-active` (see `toggle-classes.ts`); `pressedIcon` adds a shape
  change.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { toggleClasses } from './toggle-classes.ts';
  import {
    buttonShape,
    buttonSize,
    type ButtonShape,
    type ButtonVariant,
    type Size,
    type Tone,
  } from './tones.ts';
  import Tooltip from './Tooltip.svelte';

  type Props = Omit<HTMLButtonAttributes, 'type' | 'children'> & {
    /** Whether the button is pressed. Bindable. */
    pressed?: boolean | undefined;
    /** Called with the next state after a press. */
    onPressedChange?: ((pressed: boolean) => void) | undefined;
    /**
     * Colour while pressed.
     * @defaultValue `'neutral'`
     */
    tone?: Tone | undefined;
    /**
     * Look while not pressed.
     * @defaultValue `'ghost'`
     */
    variant?: ButtonVariant | undefined;
    /** @defaultValue `'md'` */
    size?: Size | undefined;
    /**
     * Outline; `'pill'` is fully rounded, as chips are.
     * @defaultValue `'default'`
     */
    shape?: ButtonShape | undefined;
    /** Leading icon. */
    icon?: Snippet<[]> | undefined;
    /** Icon shown in place of `icon` while pressed (an outlined star becomes a filled one). */
    pressedIcon?: Snippet<[]> | undefined;
    /**
     * Show the label in a tooltip on hover and focus (icon-only buttons).
     * @defaultValue `false`
     */
    tooltip?: boolean | undefined;
  } & (
      | {
          iconOnly?: false | undefined;
          label?: undefined;
          /** The button text; its accessible name. */
          children: Snippet<[]>;
        }
      | {
          /** Hide the text: only the icon shows, and `label` is the accessible name. */
          iconOnly: true;
          /** The accessible name of an icon-only button. Constant across states. */
          label: string;
          children?: undefined;
        }
    );

  let {
    pressed = $bindable(false),
    onPressedChange,
    tone = 'neutral',
    variant = 'ghost',
    size = 'md',
    shape = 'default',
    icon,
    pressedIcon,
    tooltip = false,
    iconOnly = false,
    label,
    children,
    disabled,
    class: className,
    onclick,
    ...rest
  }: Props = $props();

  type ClickEvent = MouseEvent & { currentTarget: EventTarget & HTMLButtonElement };

  /** The tooltip's and the caller's click handlers run first; a cancelled click doesn't toggle. */
  function press(event: ClickEvent, extra: Record<string, unknown>): void {
    const tip = extra['onclick'];
    if (typeof tip === 'function') tip(event);
    onclick?.(event);
    if (event.defaultPrevented) return;
    pressed = !pressed;
    onPressedChange?.(pressed);
  }
</script>

{#snippet button(extra: Record<string, unknown>)}
  <button
    {...extra}
    {...rest}
    type="button"
    {disabled}
    aria-pressed={pressed}
    data-state={pressed ? 'on' : 'off'}
    data-disabled={disabled ? '' : undefined}
    onclick={(event) => press(event, extra)}
    class={[
      'btn',
      buttonSize[size],
      buttonShape[shape],
      toggleClasses(pressed, tone, variant),
      iconOnly && 'btn-square',
      className,
    ]}
  >
    {#if pressed && pressedIcon}{@render pressedIcon()}{:else if icon}{@render icon()}{/if}
    {#if iconOnly}<span class="sr-only">{label}</span>{:else}{@render children?.()}{/if}
  </button>
{/snippet}

{#if tooltip && label !== undefined}
  <Tooltip text={label}>
    {#snippet children({ props })}{@render button(props)}{/snippet}
  </Tooltip>
{:else}
  {@render button({})}
{/if}
