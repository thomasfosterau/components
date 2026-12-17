import { afterEach, expect, onTestFinished, test, vi } from 'vite-plus/test';
import {
  LISTEN_EVERY,
  connectYouTubePlayer,
  parseYouTubeMessage,
  youtubeCommands,
  youtubePlayerSrc,
} from '../../src/lib/media/youtube-player.ts';

const embed = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=30';

test('the player src turns the JS API on for this origin and keeps the privacy-enhanced host', () => {
  const src = new URL(youtubePlayerSrc(embed, { origin: 'https://garden.example' }));
  expect(src.origin).toBe('https://www.youtube-nocookie.com');
  expect(Object.fromEntries(src.searchParams)).toEqual({
    start: '30',
    enablejsapi: '1',
    origin: 'https://garden.example',
    playsinline: '1',
    rel: '0',
    iv_load_policy: '3',
  });
});

test('options become player parameters; a loop is a playlist of the one video', () => {
  const src = new URL(
    youtubePlayerSrc(embed, {
      origin: 'https://garden.example',
      controls: false,
      muted: true,
      loop: true,
      captions: true,
      end: 90.6,
      language: 'fr-CA',
    }),
  );
  expect(src.searchParams.get('controls')).toBe('0');
  expect(src.searchParams.get('mute')).toBe('1');
  expect(src.searchParams.get('loop')).toBe('1');
  expect(src.searchParams.get('playlist')).toBe('dQw4w9WgXcQ');
  expect(src.searchParams.get('cc_load_policy')).toBe('1');
  expect(src.searchParams.get('end')).toBe('90');
  expect(src.searchParams.get('hl')).toBe('fr-CA');
});

test('a language that is not a language tag is dropped', () => {
  const src = youtubePlayerSrc(embed, {
    origin: 'https://garden.example',
    language: 'en&autoplay=1',
  });
  expect(new URL(src).searchParams.has('hl')).toBe(false);
  expect(src).not.toContain('autoplay');
});

test('info deliveries are reduced to typed fields; volume becomes 0 to 1', () => {
  expect(
    parseYouTubeMessage(
      JSON.stringify({
        event: 'infoDelivery',
        info: {
          playerState: 1,
          currentTime: 12.5,
          duration: 212,
          volume: 40,
          muted: false,
          playbackRate: 1.5,
          videoData: { title: '<img src=x onerror=alert(1)>' },
        },
      }),
    ),
  ).toEqual({
    kind: 'info',
    info: {
      state: 'playing',
      currentTime: 12.5,
      duration: 212,
      volume: 0.4,
      muted: false,
      playbackRate: 1.5,
    },
  });
});

test('newer players report time in progressState', () => {
  expect(
    parseYouTubeMessage(
      JSON.stringify({
        event: 'infoDelivery',
        info: { progressState: { current: 3, duration: 9 } },
      }),
    ),
  ).toMatchObject({ kind: 'info', info: { currentTime: 3, duration: 9 } });
});

test('ready, state changes and errors are recognised', () => {
  expect(parseYouTubeMessage('{"event":"onReady"}')).toEqual({ kind: 'ready', info: {} });
  expect(parseYouTubeMessage('{"event":"onStateChange","info":0}')).toEqual({
    kind: 'info',
    info: { state: 'ended' },
  });
  expect(parseYouTubeMessage('{"event":"onError","info":150}')).toEqual({
    kind: 'error',
    error: 'not-embeddable',
  });
  expect(parseYouTubeMessage('{"event":"onError","info":7}')).toEqual({
    kind: 'error',
    error: 'unknown',
  });
});

test('anything else is ignored', () => {
  for (const data of [
    { event: 'infoDelivery', info: { currentTime: 1 } },
    'not json',
    '[]',
    'null',
    '{"event":"onStateChange","info":42}',
    '{"event":"infoDelivery","info":"x"}',
    '{"event":"somethingElse"}',
  ])
    expect(parseYouTubeMessage(data)).toBeUndefined();
  expect(
    parseYouTubeMessage('{"event":"infoDelivery","info":{"currentTime":"12","muted":1}}'),
  ).toEqual({ kind: 'info', info: {} });
});

const settled = { paused: true, currentTime: 10, volume: 1, muted: false, playbackRate: 1 };

test('only changed settings become commands, in player units', () => {
  expect(youtubeCommands(settled, settled)).toEqual([]);
  expect(
    youtubeCommands(
      { paused: false, currentTime: 42, volume: 0.456, muted: true, playbackRate: 1.5 },
      settled,
    ),
  ).toEqual([
    { func: 'playVideo' },
    { func: 'seekTo', args: [42, true] },
    { func: 'setVolume', args: [46] },
    { func: 'mute' },
    { func: 'setPlaybackRate', args: [1.5] },
  ]);
  expect(
    youtubeCommands(
      { ...settled, paused: false, muted: true },
      { ...settled, paused: false, muted: true },
    ),
  ).toEqual([]);
  expect(youtubeCommands(settled, { ...settled, paused: false, muted: true })).toEqual([
    { func: 'pauseVideo' },
    { func: 'unMute' },
  ]);
});

test('out-of-range values are clamped, and invalid ones send nothing', () => {
  expect(youtubeCommands({ ...settled, currentTime: -5, volume: 3 }, settled)).toEqual([
    { func: 'seekTo', args: [0, true] },
    { func: 'setVolume', args: [100] },
  ]);
  expect(
    youtubeCommands(
      { ...settled, currentTime: Number.NaN, volume: Number.NaN, playbackRate: 0 },
      settled,
    ),
  ).toEqual([]);
});

let mounted: HTMLIFrameElement | undefined;

afterEach(() => {
  mounted?.remove();
  mounted = undefined;
  vi.useRealTimers();
});

/** A same-origin frame standing in for the player, whose inbox the test can read. */
const stubPlayer = async (): Promise<{ frame: HTMLIFrameElement; inbox: unknown[] }> => {
  const element = document.createElement('iframe');
  element.srcdoc = '<!doctype html><title>player</title>';
  const loaded = new Promise((resolve) =>
    element.addEventListener('load', resolve, { once: true }),
  );
  document.body.append(element);
  await loaded;
  mounted = element;
  const inbox: unknown[] = [];
  element.contentWindow?.addEventListener('message', (event) => inbox.push(JSON.parse(event.data)));
  return { frame: element, inbox };
};

const fromPlayer = (source: Window | null, origin: string, data: unknown): void => {
  window.dispatchEvent(new MessageEvent('message', { data, origin, source }));
};

test('announces itself until the player answers, then passes on only that frame’s messages', async () => {
  const { frame, inbox } = await stubPlayer();
  const received = vi.fn<(message: unknown) => void>();
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const line = connectYouTubePlayer(frame, location.origin, received);

  vi.advanceTimersByTime(LISTEN_EVERY);
  await expect.poll(() => inbox.length).toBe(2);
  expect(inbox[0]).toEqual({ event: 'listening', id: 1, channel: 'widget' });

  const ready = JSON.stringify({ event: 'onReady' });
  fromPlayer(window, location.origin, ready);
  fromPlayer(frame.contentWindow, 'https://evil.example', ready);
  fromPlayer(null, location.origin, ready);
  expect(received).not.toHaveBeenCalled();

  fromPlayer(frame.contentWindow, location.origin, ready);
  expect(received).toHaveBeenCalledExactlyOnceWith({ kind: 'ready', info: {} });

  // Answered: running every timer announces nothing more. Messages arrive in
  // order, so once the command lands, any announcement posted before it has too.
  const announced = inbox.length;
  vi.runAllTimers();
  line.send({ func: 'seekTo', args: [42, true] });
  await expect
    .poll(() => inbox.at(-1))
    .toEqual({ event: 'command', func: 'seekTo', args: [42, true], id: 1, channel: 'widget' });
  expect(inbox.length).toBe(announced + 1);

  line.close();
  fromPlayer(frame.contentWindow, location.origin, ready);
  expect(received).toHaveBeenCalledOnce();
});

test('commands are posted only to the player’s origin', async () => {
  const { frame, inbox } = await stubPlayer();
  const line = connectYouTubePlayer(frame, 'https://www.youtube-nocookie.com', () => undefined);

  line.send({ func: 'playVideo' });
  // A message the frame does accept, posted after: once it lands, the command would have.
  frame.contentWindow?.postMessage(JSON.stringify({ marker: true }), location.origin);
  await expect.poll(() => inbox).toEqual([{ marker: true }]);
  line.close();
});
