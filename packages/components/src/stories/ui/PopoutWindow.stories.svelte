<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import PopoutWindow from '../../lib/ui/PopoutWindow.svelte';
  import Popover from '../../lib/ui/Popover.svelte';

  const { Story } = defineMeta({
    title: 'UI/PopoutWindow',
    component: PopoutWindow,
    parameters: {
      docs: {
        description: {
          component:
            'Content that can pop out into an always-on-top window (Document Picture-in-Picture in Chromium, a popup elsewhere) and come back, keeping its state.',
        },
      },
    },
  });
</script>

<script lang="ts">
  let seconds = $state(0);
  let running = $state(false);
  let timer: ReturnType<typeof setInterval> | undefined;

  const toggle = (): void => {
    running = !running;
    clearInterval(timer);
    if (running) timer = setInterval(() => (seconds += 1), 1000);
  };
</script>

<Story name="Timer" asChild>
  <PopoutWindow title="Timer" class="card bg-base-100 w-72 p-4">
    <p class="text-3xl tabular-nums">{seconds}s</p>
    <button type="button" class="btn btn-primary btn-sm" onclick={toggle}>
      {running ? 'Pause' : 'Start'}
    </button>
  </PopoutWindow>
</Story>

<Story name="Always a popup, with a popover inside" asChild>
  <PopoutWindow title="Notes" mode="popup" class="card bg-base-100 w-72 p-4">
    <p>Notes beside another app.</p>
    <Popover title="Help">
      {#snippet trigger({ props })}
        <button type="button" class="btn btn-sm" {...props}>Help</button>
      {/snippet}
      The popover opens in the same window as its trigger.
    </Popover>
  </PopoutWindow>
</Story>
