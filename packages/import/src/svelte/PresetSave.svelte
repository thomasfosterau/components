<!--
  PresetSave — a name and a button that hand the mapping to the app to keep.
  How it went is a polite `status`, or an `alert` when it failed. Internal to
  `ImportMapper`.
-->
<script lang="ts">
  import { Alert, Button, FormField, TextInput } from '@thomasfosterau/components';
  import { onMount } from 'svelte';

  interface Props {
    /** The name to start with. */
    initialName: string;
    onSave: (name: string, signal: AbortSignal) => Promise<void>;
    nameLabel: string;
    saveLabel: string;
    savedLabel: string;
    nameRequiredMessage: string;
    failedMessage: string;
  }

  let {
    initialName,
    onSave,
    nameLabel,
    saveLabel,
    savedLabel,
    nameRequiredMessage,
    failedMessage,
  }: Props = $props();

  // svelte-ignore state_referenced_locally
  let name = $state(initialName);
  let status = $state<'idle' | 'unnamed' | 'saving' | 'saved' | 'failed'>('idle');
  let reason = $state('');
  let row = $state<HTMLElement | undefined>(undefined);
  const controller = new AbortController();
  onMount(() => () => controller.abort());

  const save = async (): Promise<void> => {
    const trimmed = name.trim();
    if (trimmed === '') {
      status = 'unnamed';
      row?.querySelector('input')?.focus();
      return;
    }
    status = 'saving';
    try {
      await onSave(trimmed, controller.signal);
      status = 'saved';
    } catch (cause) {
      reason = cause instanceof Error && cause.message !== '' ? ` ${cause.message}` : '';
      status = 'failed';
    }
  };
</script>

<div class="flex flex-col gap-2">
  <div class="flex flex-col items-start gap-2" bind:this={row}>
    <FormField label={nameLabel} errors={status === 'unnamed' ? [nameRequiredMessage] : []}>
      {#snippet children(control)}
        <TextInput
          {...control}
          bind:value={name}
          oninput={() => {
            status = 'idle';
          }}
        />
      {/snippet}
    </FormField>
    <Button type="button" variant="outline" disabled={status === 'saving'} onclick={save}>
      {saveLabel}
    </Button>
  </div>
  <p role="status" class="text-sm">{status === 'saved' ? savedLabel : ''}</p>
  {#if status === 'failed'}
    <Alert tone="error" live="assertive">{failedMessage}{reason}</Alert>
  {/if}
</div>
