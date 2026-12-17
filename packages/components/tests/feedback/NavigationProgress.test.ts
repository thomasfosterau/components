import { afterEach, expect, onTestFinished, test, vi } from 'vite-plus/test';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import NavigationProgress, {
  ANNOUNCE_AFTER,
  TRICKLE_EVERY,
} from '../../src/lib/feedback/NavigationProgress.svelte';
import {
  createNavigationProgress,
  type NavigationProgressApi,
} from '../../src/lib/feedback/navigation-progress.svelte.ts';
import NavigationProgressContextFixture from './fixtures/NavigationProgressContextFixture.svelte';

/** Fakes the bar's timers for the rest of the test. */
const fakeTimers = (): void => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
};

/** Moves the clock on and lets Svelte run the effects and renders that follow. */
const advance = (ms: number): void => {
  flushSync();
  vi.advanceTimersByTime(ms);
  flushSync();
};

afterEach(() => {
  vi.restoreAllMocks();
});

test('an operation shorter than the delay never shows the bar', async () => {
  const progress = createNavigationProgress();
  const screen = await render(NavigationProgress, { progress, delay: 100 });
  fakeTimers();

  progress.start();
  advance(99);
  expect(screen.getByRole('progressbar').elements()).toHaveLength(0);
  progress.done();
  advance(0);
  vi.runAllTimers();
  flushSync();

  expect(screen.getByRole('progressbar').elements()).toHaveLength(0);
});

test('a longer one shows an indeterminate bar, which completes and is removed', async () => {
  const progress = createNavigationProgress();
  const screen = await render(NavigationProgress, { progress });

  progress.start();
  const bar = screen.getByRole('progressbar', { name: 'Loading page' });
  await expect.element(bar).toBeInTheDocument();
  await expect.element(bar).not.toHaveAttribute('aria-valuenow');

  progress.done();
  await expect.poll(() => bar.element().querySelector('div')?.style.transform).toBe('scaleX(1)');
  await expect.poll(() => screen.getByRole('progressbar').elements()).toHaveLength(0);
});

test('set reports a real percentage', async () => {
  const progress = createNavigationProgress();
  const screen = await render(NavigationProgress, { progress, delay: 0 });

  progress.set(0.4);

  await expect.element(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');
  progress.increment(0.25);
  await expect.element(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '65');
});

test('concurrent operations are counted: the bar completes after the last done', () => {
  const progress = createNavigationProgress();

  progress.start();
  progress.start();
  progress.done();
  expect(progress.active).toBe(true);
  progress.done();
  expect(progress.active).toBe(false);
  progress.done();
  progress.start();
  expect(progress.active).toBe(true);
});

test('a long wait is announced once, and loadedLabel at the end', async () => {
  const progress = createNavigationProgress();
  const screen = await render(NavigationProgress, {
    progress,
    delay: 0,
    loadedLabel: 'Page loaded',
  });

  progress.start();
  const status = screen.getByRole('status');
  await expect.element(status).toHaveTextContent('');
  await expect.poll(() => status.element().textContent, { timeout: 2000 }).toBe('Loading');
  progress.done();
  await expect.element(status).toHaveTextContent('Page loaded');
});

test('a short wait announces nothing', async () => {
  const progress = createNavigationProgress();
  const screen = await render(NavigationProgress, {
    progress,
    delay: 0,
    loadedLabel: 'Page loaded',
  });
  fakeTimers();

  progress.start();
  advance(ANNOUNCE_AFTER - 1);
  progress.done();
  advance(0);
  vi.runAllTimers();
  flushSync();

  expect(screen.getByRole('status').element().textContent).toBe('');
});

test('under reduced motion the bar sits at 30% with no transition', async () => {
  const original = window.matchMedia.bind(window);
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
    const list = original(query);
    if (!query.includes('prefers-reduced-motion')) return list;
    return Object.defineProperty(list, 'matches', { value: true });
  });
  const progress = createNavigationProgress();
  const screen = await render(NavigationProgress, { progress, delay: 0 });

  fakeTimers();
  progress.start();
  advance(0);
  expect(screen.getByRole('progressbar').elements()).toHaveLength(1);
  // Several trickle intervals pass, and the bar must not have crept.
  advance(TRICKLE_EVERY * 3);
  const fill = screen.getByRole('progressbar').element().querySelector('div');

  expect(fill).not.toBeNull();
  if (fill === null) return;
  expect(getComputedStyle(fill).transitionDuration).toBe('0s');
  expect(fill.style.transform).toBe('scaleX(0.3)');
});

test('without a progress prop it draws the store setNavigationProgress published', async () => {
  let api: NavigationProgressApi | undefined;
  const screen = await render(NavigationProgressContextFixture, {
    onReady: (published: NavigationProgressApi) => {
      api = published;
    },
  });

  api?.start();
  await expect.element(screen.getByRole('progressbar')).toBeInTheDocument();
});
