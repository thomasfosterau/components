<!-- @component The password form a `PdfViewer` shows for an encrypted document when no `onPassword` handler is given. -->
<script lang="ts">
  import type { Attachment } from 'svelte/attachments';

  interface Props {
    retry: boolean;
    passwordLabel: string;
    wrongPasswordLabel: string;
    openLabel: string;
    cancelLabel: string;
    onsubmit: (password: string | undefined) => void;
  }

  let { retry, passwordLabel, wrongPasswordLabel, openLabel, cancelLabel, onsubmit }: Props =
    $props();

  const id = $props.id();
  let value = $state('');

  const focus: Attachment<HTMLInputElement> = (input) => {
    input.focus();
  };
</script>

<form
  class="mx-auto flex max-w-xs flex-col gap-2 p-6"
  onsubmit={(event) => {
    event.preventDefault();
    onsubmit(value);
    value = '';
  }}
>
  <label for="{id}-password" class="text-sm font-medium">{passwordLabel}</label>
  <input
    {@attach focus}
    id="{id}-password"
    type="password"
    autocomplete="off"
    class="input input-sm w-full"
    aria-invalid={retry ? 'true' : undefined}
    aria-describedby={retry ? `${id}-error` : undefined}
    bind:value
  />
  {#if retry}
    <p id="{id}-error" class="text-error text-sm">{wrongPasswordLabel}</p>
  {/if}
  <div class="flex justify-end gap-2">
    <button type="button" class="btn btn-sm btn-ghost" onclick={() => onsubmit(undefined)}>
      {cancelLabel}
    </button>
    <button type="submit" class="btn btn-sm btn-primary">{openLabel}</button>
  </div>
</form>
