<!-- @component
The Leave / Stay `alertdialog` for a `createLeaveGuard` guard; mount one beside the page's form.
-->
<!--
  LeaveGuardDialog — renders the question a leave guard asks. The guard owns
  the state (a promise settled by Leave or Stay) and this component only
  draws it, which is how the library asks the question without importing
  `$app/*`: a component that renders guard state is the idiomatic Svelte 5
  shape, where a guard that mounted its own dialog would have to reach the
  document from a plain `.svelte.ts` module.

  Wiring, in the app's layout or on the editing page (SvelteKit):

    const guard = createLeaveGuard({ dirty: () => form.isTainted });
    let leaving = false;
    beforeNavigate((nav) => {
      if (leaving || nav.type === 'leave' || !guard.shouldBlock()) return;
      nav.cancel();
      void guard.confirmLeave().then((leave) => {
        if (leave && nav.to) { leaving = true; void goto(nav.to.url); }
      });
    });

  `nav.type === 'leave'` (the tab closing) is the guard's `beforeunload`.

  ARIA contract: `Dialog`'s, as an alert dialog — `role="alertdialog"` named by the
  title and described by the message, `aria-modal`, a focus trap, and focus
  returned to what had it. Focus opens on Stay, the safe default, and Escape
  is Stay. There is no corner close button and an outside click does not
  dismiss: the reader must answer.
-->
<script lang="ts">
  import DialogFrame from '../feedback/DialogFrame.svelte';
  import { modalBox } from '../feedback/sizes.ts';
  import Button from '../ui/Button.svelte';
  import type { LeaveGuard } from './leave-guard.svelte.ts';

  interface Props {
    /** The guard from `createLeaveGuard`. */
    guard: LeaveGuard;
    /** Extra classes on the `modal-box`, merged last. */
    class?: string | undefined;
  }

  let { guard, class: className }: Props = $props();

  let stay: HTMLElement | null = null;
  const keepStay = (element: HTMLElement): void => {
    stay = element;
  };
  const setOpen = (next: boolean): void => {
    if (!next) guard.dialog.settle(false);
  };
</script>

<DialogFrame
  bind:open={() => guard.dialog.open, setOpen}
  title={guard.dialog.title}
  description={guard.dialog.message}
  alert
  layout="modal"
  contentClass={[modalBox, 'max-w-sm', className]}
  initialFocus={() => stay}
>
  {#snippet actions({ close })}
    <Button
      tone="error"
      variant="ghost"
      onclick={() => {
        guard.dialog.settle(true);
      }}
    >
      {guard.dialog.leaveLabel}
    </Button>
    <Button tone="primary" onclick={close} {@attach keepStay}>{guard.dialog.stayLabel}</Button>
  {/snippet}
</DialogFrame>
