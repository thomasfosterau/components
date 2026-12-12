<!-- A Toaster holding a modal Dialog, to check its toasts stay pressable while the dialog is open. -->
<script lang="ts">
  import Toaster from '../../../src/lib/feedback/Toaster.svelte';
  import DialogFixture from './DialogFixture.svelte';
  import ToasterPusher from './ToasterPusher.svelte';

  interface Props {
    onAction?: ((signal: AbortSignal) => void | Promise<void>) | undefined;
  }

  let { onAction }: Props = $props();
</script>

<Toaster actionDurationMs={0}>
  <ToasterPusher durationMs={0} {onAction} />
  <DialogFixture />
</Toaster>
