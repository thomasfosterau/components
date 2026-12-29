<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import YouTubePlayer from '../../lib/media/YouTubePlayer.svelte';
  import type { YouTubePlayerState } from '../../lib/media/youtube-player.ts';

  const { Story } = defineMeta({
    title: 'Media/YouTubePlayer',
    component: YouTubePlayer,
    parameters: {
      docs: {
        description: {
          component:
            'A YouTube video you drive from Svelte: bind `paused`, `currentTime`, `volume`, `muted` and `playbackRate`, and read `duration` and `playerState`. Nothing loads from YouTube until the button is pressed, and no YouTube script runs in the page.',
        },
      },
    },
  });

  // A local poster: the stories request nothing from YouTube until a button is pressed.
  const poster = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><rect width="16" height="9" fill="#588157"/></svg>',
  )}`;

  const clock = (seconds: number | undefined): string => {
    const whole = Math.floor(seconds ?? 0);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
  };
</script>

<script lang="ts">
  let paused = $state(true);
  let currentTime = $state(0);
  let duration = $state<number>();
  let muted = $state(false);
  let playerState = $state<YouTubePlayerState>();
  let ready = $state(false);
</script>

<Story name="Standard" asChild>
  <YouTubePlayer id="dQw4w9WgXcQ" title="Planting garlic" {poster} start={30} class="max-w-xl" />
</Story>

<Story name="Bound state" asChild>
  <div class="flex max-w-xl flex-col gap-3">
    <YouTubePlayer
      id="dQw4w9WgXcQ"
      title="Planting garlic"
      {poster}
      bind:paused
      bind:currentTime
      bind:duration
      bind:muted
      bind:playerState
      bind:ready
    />
    <div class="flex flex-wrap items-center gap-2">
      <button type="button" class="btn btn-sm" disabled={!ready} onclick={() => (paused = !paused)}>
        {paused ? 'Play' : 'Pause'}
      </button>
      <button
        type="button"
        class="btn btn-sm"
        disabled={!ready}
        onclick={() => (currentTime = Math.max(currentTime - 10, 0))}
      >
        Back 10 seconds
      </button>
      <button
        type="button"
        class="btn btn-sm"
        disabled={!ready}
        aria-pressed={muted}
        onclick={() => (muted = !muted)}
      >
        Mute
      </button>
      <output class="text-sm tabular-nums">
        {clock(currentTime)} / {clock(duration)} · {playerState ?? 'not loaded'}
      </output>
    </div>
  </div>
</Story>

<Story name="Consent gated" asChild>
  <YouTubePlayer
    id="dQw4w9WgXcQ"
    title="Planting garlic"
    {poster}
    consent={{ granted: false, grant: () => undefined }}
    class="max-w-xl"
  />
</Story>

<Story name="Not a video id" asChild>
  <YouTubePlayer id="https://youtu.be/x" title="A broken link" class="max-w-xl" />
</Story>
