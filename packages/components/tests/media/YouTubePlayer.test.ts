import { flushSync } from 'svelte';
import { expect, test, vi } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import YouTubePlayer from '../../src/lib/media/YouTubePlayer.svelte';

const poster =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="16" height="9"/%3E';
const video = { id: 'dQw4w9WgXcQ', title: 'Planting garlic', poster } as const;
const PLAYER = 'https://www.youtube-nocookie.com';

/**
 * The rendered player, pointed away from YouTube so no real player answers:
 * the test speaks for it, and reads the commands the component posts.
 */
const takeOver = async (container: HTMLElement) => {
  await expect.poll(() => container.querySelector('iframe')?.getAttribute('src')).toBeTruthy();
  const frame = container.querySelector('iframe');
  if (frame === null) throw new Error('no player iframe');
  const src = new URL(frame.src);
  // Its own URL shows the frame has arrived: a `load` event can be YouTube's page finishing first.
  // In WebKit, YouTube's page can still commit over the first one, so ask again until it holds.
  await expect
    .poll(
      () => {
        if (frame.contentDocument?.URL !== 'about:srcdoc') frame.srcdoc = '<!doctype html>';
        return frame.contentDocument?.URL;
      },
      { interval: 250 },
    )
    .toBe('about:srcdoc');
  await expect.poll(() => frame.contentDocument?.readyState).toBe('complete');
  const posted = vi.fn<(data: string, origin: string) => void>();
  Object.defineProperty(frame.contentWindow, 'postMessage', { value: posted });
  const say = (event: string, info?: unknown): void => {
    window.dispatchEvent(
      new MessageEvent('message', {
        data: JSON.stringify({ event, info }),
        origin: PLAYER,
        source: frame.contentWindow,
      }),
    );
    flushSync();
  };
  const commands = (): unknown[] =>
    posted.mock.calls
      .map(([data, origin]): [Record<string, unknown>, string] => [JSON.parse(data), origin])
      .filter(([message]) => message['event'] === 'command')
      .map(([message, origin]) => ({ func: message['func'], args: message['args'], origin }));
  return { frame, src, say, commands };
};

test('the facade loads nothing until pressed, like Embed', async () => {
  const screen = await render(YouTubePlayer, video);

  await expect
    .element(screen.getByRole('button', { name: 'Play video: Planting garlic' }))
    .toBeVisible();
  expect(screen.container.querySelector('iframe')).toBeNull();
});

test('pressing loads a sandboxed, privacy-enhanced player for this page’s origin', async () => {
  const screen = await render(YouTubePlayer, { ...video, start: 30, controls: false });

  await userEvent.click(screen.getByRole('button', { name: 'Play video: Planting garlic' }));
  const { frame, src } = await takeOver(screen.container);

  expect(src.origin).toBe(PLAYER);
  expect(src.pathname).toBe('/embed/dQw4w9WgXcQ');
  expect(src.searchParams.get('enablejsapi')).toBe('1');
  expect(src.searchParams.get('origin')).toBe(location.origin);
  expect(src.searchParams.get('start')).toBe('30');
  expect(src.searchParams.get('controls')).toBe('0');
  expect(frame.title).toBe('Planting garlic');
  expect(frame.getAttribute('sandbox')).not.toContain('allow-top-navigation');
  expect(document.activeElement).toBe(frame);
});

test('the player’s reports reach the bound values and callbacks', async () => {
  const onReady = vi.fn<() => void>();
  const onStateChange = vi.fn<(state: string) => void>();
  const onEnded = vi.fn<() => void>();
  const onError = vi.fn<(error: string) => void>();
  const screen = await render(YouTubePlayer, {
    ...video,
    eager: true,
    onReady,
    onStateChange,
    onEnded,
    onError,
  });
  const { say, commands } = await takeOver(screen.container);

  say('onReady', { duration: 212, currentTime: 0, playerState: 5 });
  expect(onReady).toHaveBeenCalledOnce();
  expect(commands()).toEqual([]);

  say('infoDelivery', { playerState: 1, currentTime: 12.5, volume: 40, muted: true });
  expect(onStateChange).toHaveBeenLastCalledWith('playing');
  say('onStateChange', 0);
  expect(onEnded).toHaveBeenCalledOnce();
  say('onError', 101);
  expect(onError).toHaveBeenCalledWith('not-embeddable');
  // The player's own reports are never echoed back as commands.
  expect(commands()).toEqual([]);
});

test('messages from another origin are ignored', async () => {
  const onReady = vi.fn<() => void>();
  const screen = await render(YouTubePlayer, { ...video, eager: true, onReady });
  const { frame } = await takeOver(screen.container);

  window.dispatchEvent(
    new MessageEvent('message', {
      data: '{"event":"onReady"}',
      origin: 'https://www.youtube.com.evil.example',
      source: frame.contentWindow,
    }),
  );
  expect(onReady).not.toHaveBeenCalled();
});

test('writing a bound value sends the matching command, to the player’s origin only', async () => {
  const screen = await render(YouTubePlayer, { ...video, eager: true, volume: 0.5 });
  const player = screen.component;
  const { say, commands } = await takeOver(screen.container);

  say('onReady', { volume: 100, muted: false, playbackRate: 1, playerState: 5 });
  expect(commands()).toEqual([{ func: 'setVolume', args: [50], origin: PLAYER }]);

  player.play();
  player.seek(42);
  flushSync();
  expect(commands().slice(1)).toEqual([
    { func: 'playVideo', args: [], origin: PLAYER },
    { func: 'seekTo', args: [42, true], origin: PLAYER },
  ]);
});

test('an id that is not a YouTube video id shows why, and loads nothing', async () => {
  const screen = await render(YouTubePlayer, {
    id: '"><script>alert(1)</script>',
    title: 'Not a video',
    eager: true,
  });

  await expect.element(screen.getByText('This content can’t be embedded.')).toBeVisible();
  expect(screen.container.querySelector('iframe')).toBeNull();
});
