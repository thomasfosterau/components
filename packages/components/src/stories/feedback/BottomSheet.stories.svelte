<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import BottomSheet from '../../lib/feedback/BottomSheet.svelte';
  import Button from '../../lib/ui/Button.svelte';

  const { Story } = defineMeta({
    title: 'Feedback/BottomSheet',
    component: BottomSheet,
    parameters: {
      viewport: { defaultViewport: 'mobile1' },
      docs: {
        description: {
          component:
            "A sheet that rests at detents. Drag the grabber, or focus it and use ↑/↓, Home and End. Modal by default, with the same dialog contract as `Drawer`; `modal={false}` is a named region over a page that stays usable, where Escape collapses rather than closes. `interactiveBelow` keeps a modal sheet's lower detents non-modal.",
        },
      },
    },
  });

  const beds = Array.from({ length: 24 }, (_, i) => `Bed ${i + 1}`);

  let modalOpen = $state(false);
  let mapDetent = $state(0);
  let mapOpen = $state(true);
  let peekOpen = $state(true);
  let fitOpen = $state(false);
  let pinnedOpen = $state(false);
  let noteOpen = $state(false);
</script>

{#snippet bedList()}
  <ul class="divide-base-300 divide-y">
    {#each beds as bed (bed)}
      <li class="py-2">{bed}</li>
    {/each}
  </ul>
{/snippet}

<Story name="Modal with detents" asChild>
  <Button onclick={() => (modalOpen = true)}>Show results</Button>
  <BottomSheet
    bind:open={modalOpen}
    title="Results"
    description="24 beds within 1 km."
    detents={[0.25, 0.5, 0.92]}
    detentLabels={['Peek', 'Half', 'Full']}
  >
    {@render bedList()}
  </BottomSheet>
</Story>

<Story name="Non-modal over a map" asChild>
  <div class="bg-base-200 text-base-content/60 flex h-[80dvh] items-start justify-center pt-8">
    <Button onclick={() => (mapOpen = true)}>Map (still usable): show results</Button>
  </div>
  <BottomSheet
    bind:open={mapOpen}
    bind:detent={mapDetent}
    modal={false}
    title="Results"
    detents={[0.2, 0.5, 0.92]}
    detentLabels={['Collapsed', 'Half', 'Full']}
  >
    {@render bedList()}
  </BottomSheet>
</Story>

<Story name="Modal only when pulled up" asChild>
  <div class="bg-base-200 text-base-content/60 flex h-[80dvh] items-start justify-center pt-8">
    <Button onclick={() => (peekOpen = true)}>Map (usable at Peek): show results</Button>
  </div>
  <BottomSheet
    bind:open={peekOpen}
    interactiveBelow={0}
    title="Results"
    detents={[0.2, 0.5, 0.92]}
    detentLabels={['Peek', 'Half', 'Full']}
  >
    {@render bedList()}
  </BottomSheet>
</Story>

<Story name="Fit to content" asChild>
  <Button onclick={() => (fitOpen = true)}>Bed 4 actions</Button>
  <BottomSheet bind:open={fitOpen} title="Bed 4" detents={['content']}>
    <p>Two metres by 1.2, loam, last watered on Tuesday.</p>
    {#snippet actions({ close })}
      <Button variant="ghost" onclick={close}>Cancel</Button>
      <Button tone="primary" onclick={close}>Open the bed</Button>
    {/snippet}
  </BottomSheet>
</Story>

<Story name="Not dismissible by drag" asChild>
  <Button onclick={() => (pinnedOpen = true)}>Show the sheet</Button>
  <BottomSheet
    bind:open={pinnedOpen}
    title="Planting plan"
    dismissible={false}
    detents={[0.4, 0.92]}
  >
    <p>Dragging below the lowest detent snaps back; the close button still closes it.</p>
  </BottomSheet>
</Story>

<Story name="Above the keyboard" asChild>
  <Button onclick={() => (noteOpen = true)}>Add a note</Button>
  <BottomSheet bind:open={noteOpen} title="Note for bed 4" detents={['content']}>
    <label class="floating-label">
      <span>Note</span>
      <input class="input w-full" placeholder="Note" />
    </label>
    <p class="text-base-content/70 mt-2 text-sm">
      On a phone, the sheet rises with the software keyboard instead of sitting under it.
    </p>
    {#snippet actions({ close })}
      <Button variant="ghost" onclick={close}>Cancel</Button>
      <Button tone="primary" onclick={close}>Save</Button>
    {/snippet}
  </BottomSheet>
</Story>
