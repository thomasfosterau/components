/**
 * The YouTube IFrame Player API's postMessage protocol, spoken directly so no
 * script from YouTube runs in the page: the player's `src`, a parser that
 * accepts only the fields `YouTubePlayer` reads, and a connection that talks
 * to one iframe on one origin.
 *
 * @module
 */

import { clamp } from '../internal/clamp.ts';

/** Where the player is, as the IFrame API's `onStateChange` reports it. */
export type YouTubePlayerState =
  | 'unstarted'
  | 'ended'
  | 'playing'
  | 'paused'
  | 'buffering'
  | 'cued';

/** Why the player stopped, as the IFrame API's `onError` reports it. */
export type YouTubePlayerError =
  | 'invalid-parameter'
  | 'html5'
  | 'not-found'
  | 'not-embeddable'
  | 'unknown';

/** Player parameters `YouTubePlayer` sets on the embed URL. */
interface YouTubePlayerOptions {
  /** The page's origin, which the player checks and posts back to. */
  readonly origin: string;
  /** Show YouTube's controls. */
  readonly controls?: boolean | undefined;
  /** Start muted. */
  readonly muted?: boolean | undefined;
  /** Play the video again when it ends. */
  readonly loop?: boolean | undefined;
  /** Show captions by default. */
  readonly captions?: boolean | undefined;
  /** Stop at this time, in seconds. */
  readonly end?: number | undefined;
  /** The player's interface and default caption language: `en`, `fr-ca`. */
  readonly language?: string | undefined;
}

/** What the player has reported so far; every field is optional because each message carries only some. */
export interface YouTubePlayerInfo {
  readonly state?: YouTubePlayerState | undefined;
  readonly currentTime?: number | undefined;
  readonly duration?: number | undefined;
  /** 0 to 1, as on a media element. */
  readonly volume?: number | undefined;
  readonly muted?: boolean | undefined;
  readonly playbackRate?: number | undefined;
}

/** A message from the player, reduced to what `YouTubePlayer` uses. */
export type YouTubePlayerMessage =
  | { readonly kind: 'info'; readonly info: YouTubePlayerInfo }
  | { readonly kind: 'ready'; readonly info: YouTubePlayerInfo }
  | { readonly kind: 'error'; readonly error: YouTubePlayerError };

/** The player commands `YouTubePlayer` sends, with their arguments. */
export type YouTubePlayerCommand =
  | { readonly func: 'playVideo' | 'pauseVideo' | 'stopVideo' | 'mute' | 'unMute' }
  | { readonly func: 'seekTo'; readonly args: readonly [seconds: number, allowSeekAhead: true] }
  | { readonly func: 'setVolume'; readonly args: readonly [percent: number] }
  | { readonly func: 'setPlaybackRate'; readonly args: readonly [rate: number] };

const STATES: Readonly<Record<number, YouTubePlayerState>> = {
  [-1]: 'unstarted',
  0: 'ended',
  1: 'playing',
  2: 'paused',
  3: 'buffering',
  5: 'cued',
};

const ERRORS: Readonly<Record<number, YouTubePlayerError>> = {
  2: 'invalid-parameter',
  5: 'html5',
  100: 'not-found',
  101: 'not-embeddable',
  150: 'not-embeddable',
};

const LANGUAGE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i;

/**
 * The player's `src`: `embed` (an `Embed` source's `src`, already validated)
 * with the JS API on and `origin` set, so the player answers only this page.
 */
export const youtubePlayerSrc = (embed: string, options: YouTubePlayerOptions): string => {
  const url = new URL(embed);
  const params = url.searchParams;
  params.set('enablejsapi', '1');
  params.set('origin', options.origin);
  params.set('playsinline', '1');
  params.set('rel', '0');
  params.set('iv_load_policy', '3');
  if (options.controls === false) params.set('controls', '0');
  if (options.muted === true) params.set('mute', '1');
  if (options.captions === true) params.set('cc_load_policy', '1');
  if (options.loop === true) {
    params.set('loop', '1');
    // A single video loops only as a one-item playlist of itself.
    params.set('playlist', url.pathname.split('/').at(-1) ?? '');
  }
  if (options.end !== undefined && Number.isFinite(options.end) && options.end > 0)
    params.set('end', String(Math.floor(options.end)));
  if (options.language !== undefined && LANGUAGE.test(options.language)) {
    params.set('hl', options.language);
    params.set('cc_lang_pref', options.language);
  }
  return url.href;
};

type Fields = Readonly<Record<string, unknown>>;

const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const finite = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

const parseInfo = (raw: Fields): YouTubePlayerInfo => {
  const progress = isFields(raw['progressState']) ? raw['progressState'] : {};
  const volume = finite(raw['volume']);
  const state = finite(raw['playerState']);
  return {
    state: state === undefined ? undefined : STATES[state],
    currentTime: finite(raw['currentTime']) ?? finite(progress['current']),
    duration: finite(raw['duration']) ?? finite(progress['duration']),
    volume: volume === undefined ? undefined : clamp(volume / 100, 0, 1),
    muted: typeof raw['muted'] === 'boolean' ? raw['muted'] : undefined,
    playbackRate: finite(raw['playbackRate']),
  };
};

/**
 * A message's data as the player sends it (a JSON string), or `undefined`
 * for anything else: other widgets' messages, unknown events, malformed JSON.
 */
export const parseYouTubeMessage = (data: unknown): YouTubePlayerMessage | undefined => {
  if (typeof data !== 'string' || data.length > 65_536) return undefined;
  let message: unknown;
  try {
    message = JSON.parse(data);
  } catch {
    return undefined;
  }
  if (!isFields(message)) return undefined;
  const info = message['info'];
  switch (message['event']) {
    case 'initialDelivery':
    case 'infoDelivery':
      return isFields(info) ? { kind: 'info', info: parseInfo(info) } : undefined;
    case 'onReady':
      return { kind: 'ready', info: isFields(info) ? parseInfo(info) : {} };
    case 'onStateChange': {
      const state = STATES[finite(info) ?? Number.NaN];
      return state === undefined ? undefined : { kind: 'info', info: { state } };
    }
    case 'onPlaybackRateChange': {
      const playbackRate = finite(info);
      return playbackRate === undefined ? undefined : { kind: 'info', info: { playbackRate } };
    }
    case 'onError':
      return { kind: 'error', error: ERRORS[finite(info) ?? Number.NaN] ?? 'unknown' };
    default:
      return undefined;
  }
};

/** An open line to one player iframe. */
export interface YouTubePlayerConnection {
  /** Send a command; the player ignores commands until it is ready. */
  readonly send: (command: YouTubePlayerCommand) => void;
  /** Stop listening. */
  readonly close: () => void;
}

/** How often, in ms, the line announces itself until the player answers. */
export const LISTEN_EVERY = 250;
const LISTEN_TRIES = 40;

/**
 * Listen to `frame`'s player: only messages whose source is that iframe's
 * window and whose origin is `origin` reach `onMessage`, and commands are
 * posted to `origin` alone. Until the player first answers, the page
 * announces itself (`listening`) every 250 ms, for up to ten seconds.
 */
export const connectYouTubePlayer = (
  frame: HTMLIFrameElement,
  origin: string,
  onMessage: (message: YouTubePlayerMessage) => void,
): YouTubePlayerConnection => {
  const id = 1;
  const post = (message: Fields): void => {
    frame.contentWindow?.postMessage(JSON.stringify({ ...message, id, channel: 'widget' }), origin);
  };

  let tries = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const stopListening = (): void => {
    clearInterval(timer);
    timer = undefined;
  };
  const announce = (): void => {
    tries += 1;
    if (tries > LISTEN_TRIES) stopListening();
    else post({ event: 'listening' });
  };

  const receive = (event: MessageEvent): void => {
    if (event.origin !== origin || event.source === null || event.source !== frame.contentWindow)
      return;
    const message = parseYouTubeMessage(event.data);
    if (message === undefined) return;
    stopListening();
    onMessage(message);
  };

  const start = (): void => {
    stopListening();
    tries = 0;
    announce();
    timer = setInterval(announce, LISTEN_EVERY);
  };

  window.addEventListener('message', receive);
  frame.addEventListener('load', start);
  start();

  return {
    send: (command) =>
      post({ event: 'command', func: command.func, args: 'args' in command ? command.args : [] }),
    close: () => {
      stopListening();
      window.removeEventListener('message', receive);
      frame.removeEventListener('load', start);
    },
  };
};

/** The values a page can set on the player, in media-element units. */
export interface YouTubePlayerSettings {
  readonly paused: boolean;
  readonly currentTime: number;
  /** 0 to 1. */
  readonly volume: number;
  readonly muted: boolean;
  readonly playbackRate: number;
}

/** The commands that take the player from `had` to `want`; invalid numbers send nothing. */
export const youtubeCommands = (
  want: YouTubePlayerSettings,
  had: YouTubePlayerSettings,
): YouTubePlayerCommand[] => {
  const commands: YouTubePlayerCommand[] = [];
  if (want.paused !== had.paused) commands.push({ func: want.paused ? 'pauseVideo' : 'playVideo' });
  if (want.currentTime !== had.currentTime && Number.isFinite(want.currentTime))
    commands.push({ func: 'seekTo', args: [Math.max(want.currentTime, 0), true] });
  if (want.volume !== had.volume && Number.isFinite(want.volume))
    commands.push({ func: 'setVolume', args: [Math.round(clamp(want.volume, 0, 1) * 100)] });
  if (want.muted !== had.muted) commands.push({ func: want.muted ? 'mute' : 'unMute' });
  if (want.playbackRate !== had.playbackRate && want.playbackRate > 0)
    commands.push({ func: 'setPlaybackRate', args: [want.playbackRate] });
  return commands;
};
