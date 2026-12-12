<!--
  The chip box `Combobox` wears with `multiple`: a daisyUI `input` holding a
  `role="list"` of chips, each with a remove button, then the text input
  passed as `children`. Keyboard handling stays with the owner, which knows
  how the chips and the input relate.
-->
<script lang="ts">
  import { X } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import { inputSize, type FieldSize } from './field-types.ts';

  interface Props {
    /** One entry per chip, in order; `key` must be unique. */
    chips: readonly { key: string; label: string }[];
    /** The remove button's name, from the chip's label. */
    removeLabel: (label: string) => string;
    /** The remove buttons, by index, for the owner to move focus. Bindable. */
    buttons?: (HTMLButtonElement | null)[] | undefined;
    onRemove: (index: number) => void;
    onChipKeydown: (event: KeyboardEvent, index: number) => void;
    disabled?: boolean | undefined;
    invalid?: boolean | undefined;
    size?: FieldSize | undefined;
    /** The text input, after the chips. */
    children: Snippet;
  }

  let {
    chips,
    removeLabel,
    buttons = $bindable([]),
    onRemove,
    onChipKeydown,
    disabled = false,
    invalid = false,
    size = 'md',
    children,
  }: Props = $props();
</script>

<div
  class={[
    'input h-auto min-h-(--size) w-full flex-wrap items-center gap-1 py-1',
    inputSize[size],
    invalid && 'input-error',
  ]}
>
  {#if chips.length > 0}
    <ul role="list" class="flex flex-wrap gap-1">
      {#each chips as chip, index (chip.key)}
        <li class="badge badge-soft gap-1 pe-0">
          <span>{chip.label}</span>
          <button
            bind:this={buttons[index]}
            type="button"
            {disabled}
            class="btn btn-circle btn-ghost btn-xs"
            onclick={() => onRemove(index)}
            onkeydown={(event) => onChipKeydown(event, index)}
          >
            <X class="size-3" aria-hidden="true" />
            <span class="sr-only">{removeLabel(chip.label)}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  {@render children()}
</div>
