<!-- A Toaster with a descendant that pushes into it: `getToaster()` has to run
     during a child's init, which a `.ts` test has no way to arrange. -->
<script lang="ts">
  import Toaster from '../../../src/lib/feedback/Toaster.svelte';
  import type { ToastPosition } from '../../../src/lib/feedback/sizes.ts';
  import type { ToasterRelay } from '../../../src/lib/feedback/toaster-relay.ts';
  import ToasterPusher from './ToasterPusher.svelte';

  interface Props {
    position?: ToastPosition | undefined;
    regionLabel?: string | undefined;
    dismissLabel?: string | undefined;
    durationMs?: number | undefined;
    actionDurationMs?: number | undefined;
    actionHint?: ((label: string) => string) | undefined;
    formatActionError?: ((error: unknown) => string) | undefined;
    toastDurationMs?: number | undefined;
    onAction?: ((signal: AbortSignal) => void | Promise<void>) | undefined;
    work?: (() => Promise<number>) | undefined;
    relay?: ToasterRelay | undefined;
  }

  let {
    position,
    regionLabel,
    dismissLabel,
    durationMs,
    actionDurationMs,
    actionHint,
    formatActionError,
    toastDurationMs,
    onAction,
    work,
    relay,
  }: Props = $props();
</script>

<Toaster
  {position}
  {regionLabel}
  {dismissLabel}
  {durationMs}
  {actionDurationMs}
  {actionHint}
  {formatActionError}
  {relay}
>
  <ToasterPusher durationMs={toastDurationMs} {onAction} {work} />
  <button type="button">Elsewhere</button>
</Toaster>
