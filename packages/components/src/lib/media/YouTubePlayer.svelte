<!-- @component
A YouTube video you can drive from Svelte: bind `paused`, `currentTime`, `volume`, `muted` and `playbackRate`, read `duration` and `playerState`, and hear about readiness, errors and the end through callbacks. It is `Embed`'s click-to-load facade on `youtube-nocookie.com`, and it speaks the IFrame Player API's messages itself, so no script from YouTube runs in the page.
-->
<!--
  Messages are accepted only from this iframe's window on the player's
  origin, commands are posted to that origin alone, and the iframe is
  sandboxed so it can't navigate the page. Writes to a bound value become
  player commands once the player is ready; until then `muted` and `start`
  go in the URL, and everything else is applied when it becomes ready.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { getComponentsContext } from '../context.svelte.ts';
  import Embed, { type EmbedConsent } from './Embed.svelte';
  import type { EmbedSource } from './embed-providers.ts';
  import {
    connectYouTubePlayer,
    youtubeCommands,
    youtubePlayerSrc,
    type YouTubePlayerCommand,
    type YouTubePlayerConnection,
    type YouTubePlayerError,
    type YouTubePlayerInfo,
    type YouTubePlayerMessage,
    type YouTubePlayerState,
  } from './youtube-player.ts';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
    /** The 11-character video id: `dQw4w9WgXcQ`. Anything else shows `unavailableLabel`. */
    id: string;
    /** The iframe's title and the video's name: "Planting garlic". */
    title: string;
    /** Poster override; YouTube's thumbnail otherwise. */
    poster?: string | undefined;
    /**
     * Width over height.
     * @defaultValue `16 / 9`
     */
    aspect?: number | undefined;
    /** Start time in seconds. */
    start?: number | undefined;
    /** Stop time in seconds. */
    end?: number | undefined;
    /**
     * Show YouTube's own controls. Turn them off only when the page supplies its own.
     * @defaultValue `true`
     */
    controls?: boolean | undefined;
    /**
     * Play again from the start when the video ends.
     * @defaultValue `false`
     */
    loop?: boolean | undefined;
    /**
     * Show captions by default.
     * @defaultValue `false`
     */
    captions?: boolean | undefined;
    /** The player's interface and caption language (`en`, `fr-ca`); the components context's locale otherwise. */
    language?: string | undefined;
    /** Load nothing until this consent is granted; activating the button grants it. */
    consent?: EmbedConsent | undefined;
    /**
     * Load the player at once, with no facade, when the page exists for the video. Never autoplays.
     * @defaultValue `false`
     */
    eager?: boolean | undefined;
    /**
     * Whether the video is paused. Set it to play or pause.
     * @defaultValue `true`
     */
    paused?: boolean | undefined;
    /**
     * The playhead in seconds, updated about four times a second while playing. Set it to seek.
     * @defaultValue `0`
     */
    currentTime?: number | undefined;
    /** The video's length in seconds, once the player knows it. Read-only. */
    duration?: number | undefined;
    /**
     * Volume from 0 to 1.
     * @defaultValue `1`
     */
    volume?: number | undefined;
    /**
     * Whether the sound is muted.
     * @defaultValue `false`
     */
    muted?: boolean | undefined;
    /**
     * Playback speed; YouTube offers 0.25 to 2.
     * @defaultValue `1`
     */
    playbackRate?: number | undefined;
    /** Where the player is: `unstarted`, `playing`, `paused`, `buffering`, `cued` or `ended`. Read-only. */
    playerState?: YouTubePlayerState | undefined;
    /**
     * Whether the player has loaded and accepts commands. Read-only.
     * @defaultValue `false`
     */
    ready?: boolean | undefined;
    /** The player loaded and accepts commands. */
    onReady?: (() => void) | undefined;
    /** The player's state changed. */
    onStateChange?: ((state: YouTubePlayerState) => void) | undefined;
    /** The video reached its end (or `end`). */
    onEnded?: (() => void) | undefined;
    /** The player can't play the video: it doesn't exist, is private, or its owner disallows embedding. */
    onError?: ((error: YouTubePlayerError) => void) | undefined;
    /**
     * The facade's button.
     * @defaultValue `` (title) => `Play video: ${title}` ``
     */
    playLabel?: ((title: string) => string) | undefined;
    /**
     * The button while `consent` is not granted.
     * @defaultValue `` (provider, video) => `Allow ${provider} content and ${video ? 'play' : 'load'}` ``
     */
    allowLabel?: ((provider: string, video: boolean) => string) | undefined;
    /**
     * What loading will do, describing the button.
     * @defaultValue `` (provider) => `This will load content from ${provider}, which may set cookies.` ``
     */
    privacyNotice?: ((provider: string) => string) | undefined;
    /**
     * The fallback link's text.
     * @defaultValue `` (provider) => `Open on ${provider}` ``
     */
    linkLabel?: ((provider: string) => string) | undefined;
    /**
     * Shown when `id` is not a YouTube video id.
     * @defaultValue `'This content can’t be embedded.'`
     */
    unavailableLabel?: string | undefined;
  }

  let {
    id,
    title,
    start,
    end,
    controls = true,
    loop = false,
    captions = false,
    language,
    paused = $bindable(true),
    currentTime = $bindable(0),
    duration = $bindable(),
    volume = $bindable(1),
    muted = $bindable(false),
    playbackRate = $bindable(1),
    playerState = $bindable(),
    ready = $bindable(false),
    onReady,
    onStateChange,
    onEnded,
    onError,
    ...rest
  }: Props = $props();

  const context = getComponentsContext();

  const playerLanguage = $derived.by(() => {
    if (language !== undefined) return language;
    const locale = context.locale();
    return typeof locale === 'string' ? locale : locale?.[0];
  });

  let connection: YouTubePlayerConnection | undefined;
  /** What the player last said (or was last told), so only the page's own writes become commands. */
  const reported = { paused: true, currentTime: 0, volume: 1, muted: false, playbackRate: 1 };

  const send = (command: YouTubePlayerCommand): void => {
    if (ready) connection?.send(command);
  };

  const applyState = (next: YouTubePlayerState): void => {
    if (next === playerState) return;
    playerState = next;
    // Buffering leaves `paused` as it was: it happens both while playing and while seeking a paused video.
    if (next !== 'buffering') paused = reported.paused = next !== 'playing';
    onStateChange?.(next);
    if (next === 'ended') onEnded?.();
  };

  /** Take the player's values: all of them, or, before it is ready, only those the page doesn't set. */
  const apply = (info: YouTubePlayerInfo, all: boolean): void => {
    if (info.duration !== undefined && info.duration > 0) duration = info.duration;
    if (info.currentTime !== undefined) currentTime = reported.currentTime = info.currentTime;
    reported.volume = info.volume ?? reported.volume;
    reported.muted = info.muted ?? reported.muted;
    reported.playbackRate = info.playbackRate ?? reported.playbackRate;
    if (all) {
      volume = reported.volume;
      muted = reported.muted;
      playbackRate = reported.playbackRate;
    }
    if (info.state !== undefined) adoptState(info.state, all);
  };

  const adoptState = (next: YouTubePlayerState, all: boolean): void => {
    if (all || next === 'playing') {
      applyState(next);
      return;
    }
    // Before it is ready, a stopped player keeps the page's `paused`, so `bind:paused={false}` plays once it can.
    playerState = next;
    reported.paused = true;
  };

  const receive = (message: YouTubePlayerMessage): void => {
    switch (message.kind) {
      case 'info':
        apply(message.info, ready);
        break;
      case 'ready':
        apply(message.info, false);
        ready = true;
        onReady?.();
        break;
      case 'error':
        onError?.(message.error);
        break;
      default:
        // The type-aware lint can't read `.svelte`; this makes a new kind a type error.
        message satisfies never;
    }
  };

  // Bound values the page wrote become commands. The player's own reports
  // update `reported` first, so they compare equal and send nothing.
  $effect(() => {
    const want = { paused, currentTime, volume, muted, playbackRate };
    if (!ready) return;
    untrack(() => {
      for (const command of youtubeCommands(want, reported)) send(command);
      Object.assign(reported, want);
    });
  });

  /** Point the iframe at the player and open the line to it; a new video or option reloads it. */
  const player =
    (source: EmbedSource) =>
    (frame: HTMLIFrameElement): (() => void) => {
      const src = youtubePlayerSrc(source.src, {
        origin: window.location.origin,
        controls,
        loop,
        captions,
        end,
        language: playerLanguage,
        muted: untrack(() => muted),
      });
      untrack(() => {
        ready = false;
        playerState = undefined;
        duration = undefined;
        Object.assign(reported, {
          paused: true,
          currentTime: 0,
          volume: 1,
          muted: false,
          playbackRate: 1,
        });
      });
      const line = connectYouTubePlayer(frame, new URL(src).origin, receive);
      connection = line;
      frame.src = src;
      return () => {
        line.close();
        if (connection === line) connection = undefined;
      };
    };

  /** Play the video. */
  export function play(): void {
    paused = false;
  }

  /** Pause the video. */
  export function pause(): void {
    paused = true;
  }

  /** Jump to `seconds`. */
  export function seek(seconds: number): void {
    currentTime = seconds;
  }

  /** Stop playing and loading the video. */
  export function stop(): void {
    send({ func: 'stopVideo' });
  }
</script>

<Embed {...rest} provider="youtube" {id} {title} {start}>
  {#snippet frame(source, focus)}
    <!-- The src is set by the attachment, in the browser, where the page's origin is known. -->
    <iframe
      {title}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowfullscreen
      sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
      referrerpolicy="strict-origin-when-cross-origin"
      class="absolute inset-0 size-full border-0"
      {@attach player(source)}
      {@attach focus}
    ></iframe>
  {/snippet}
</Embed>
