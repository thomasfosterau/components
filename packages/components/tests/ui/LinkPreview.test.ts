import { page, userEvent } from 'vite-plus/test/browser';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import LinkPreviewFixture from './fixtures/LinkPreviewFixture.svelte';
import LinkPreviewWrapFixture from './fixtures/LinkPreviewWrapFixture.svelte';
import { flushSync } from 'svelte';

const card = (): Element | undefined =>
  [...document.querySelectorAll('[data-link-preview-content]')].find((element) =>
    element.textContent?.includes('rose'),
  );

let resolveLoad: (value: string) => void = () => {};
const pendingLoad = (): Promise<string> =>
  new Promise((done) => {
    resolveLoad = done;
  });

test('the link keeps its name and href, without button or popup semantics', async () => {
  const screen = await render(LinkPreviewFixture);

  const link = screen.getByRole('link', { name: 'Rosa canina' });
  await expect.element(link).toHaveAttribute('href', '/taxa/rosa-canina');
  for (const attribute of ['role', 'aria-haspopup', 'aria-expanded', 'aria-controls']) {
    expect(link.element().hasAttribute(attribute)).toBe(false);
  }
});

test('keyboard focus opens the card; Escape closes it and the link keeps focus', async () => {
  const screen = await render(LinkPreviewFixture);
  screen.getByRole('button', { name: 'Before' }).element().focus();

  await userEvent.tab();
  const link = screen.getByRole('link', { name: 'Rosa canina' });
  await expect.element(link).toHaveFocus();
  await expect.poll(() => card()?.textContent).toContain('Dog rose.');

  await userEvent.keyboard('{Escape}');
  await expect.poll(card).toBeUndefined();
  await expect.element(link).toHaveFocus();
});

test('Escape closes the card at once, even with the pointer resting on it', async () => {
  const screen = await render(LinkPreviewFixture);
  screen.getByRole('button', { name: 'Before' }).element().focus();

  const before = screen.getByRole('button', { name: 'Before' }).element();
  await userEvent.tab();
  await expect.poll(card).toBeDefined();
  const { left, top, width, height } = card()!.getBoundingClientRect();
  await userEvent.keyboard('{Escape}');
  await expect.poll(card).toBeUndefined();

  // Park the pointer where the card will appear, without touching the link.
  const pad = document.createElement('div');
  pad.style.cssText = `position: fixed; left: ${left + width / 2}px; top: ${top + height / 2}px; width: 4px; height: 4px`;
  pad.dataset.testid = 'pad';
  document.body.append(pad);
  // By test id: an element is located by its position among the `div`s, which
  // a closing card's wrapper can still shift.
  await userEvent.hover(page.getByTestId('pad'));
  pad.remove();

  before.focus();
  await userEvent.tab();
  await expect.poll(card).toBeDefined();
  await userEvent.keyboard('{Escape}');
  await expect.poll(card).toBeUndefined();
});

test('the card is not in the Tab order', async () => {
  const screen = await render(LinkPreviewFixture);
  screen.getByRole('button', { name: 'Before' }).element().focus();

  await userEvent.tab();
  await expect.poll(card).toBeDefined();
  await userEvent.tab();

  await expect.element(screen.getByRole('button', { name: 'After' })).toHaveFocus();
});

test('the focus a click gives does not open it', async () => {
  const screen = await render(LinkPreviewFixture, {});
  const link = screen.getByRole('link', { name: 'Rosa canina' });
  link.element().addEventListener('click', (event) => event.preventDefault());

  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    await link.click();
    expect(document.activeElement).toBe(link.element());
    // Leaving cancels the hover's pending open; an open the focus started would survive it.
    await userEvent.hover(screen.getByRole('button', { name: 'After' }));
    vi.runAllTimers();
    flushSync();
    expect(card()?.getAttribute('data-state')).not.toBe('open');
  } finally {
    vi.useRealTimers();
  }
});

test('load runs once, shows a skeleton meanwhile, and keeps its result', async () => {
  const load = vi.fn<(signal: AbortSignal) => Promise<string>>(pendingLoad);
  const screen = await render(LinkPreviewFixture, { load });

  await screen.rerender({ open: true });
  await expect.element(screen.getByRole('status', { name: 'Loading preview' })).toBeInTheDocument();
  resolveLoad('Common in hedgerows.');
  await expect.poll(() => card()?.textContent).toContain('Common in hedgerows.');

  await screen.rerender({ open: false });
  await screen.rerender({ open: true });
  await expect.poll(() => card()?.textContent).toContain('Common in hedgerows.');
  expect(load).toHaveBeenCalledOnce();
});

test('closing before load settles aborts its signal', async () => {
  const signals: AbortSignal[] = [];
  const load = vi.fn<(signal: AbortSignal) => Promise<string>>((signal) => {
    signals.push(signal);
    return new Promise(() => {});
  });
  const screen = await render(LinkPreviewFixture, { load });

  await screen.rerender({ open: true });
  await expect.poll(() => signals.length).toBe(1);
  await screen.rerender({ open: false });

  await expect.poll(() => signals[0]?.aborted).toBe(true);
});

test('a wrapped link places the card against the line the pointer rested on', async () => {
  const screen = await render(LinkPreviewWrapFixture);
  const link = screen.getByRole('link');
  const lines = [...link.element().getClientRects()];
  expect(lines.length).toBeGreaterThan(2);
  const first = lines[0]!;
  const box = link.element().getBoundingClientRect();

  await userEvent.hover(link, {
    position: { x: first.left - box.left + 4, y: first.top - box.top + 4 },
  });
  const content = screen.getByText('A scrambling wild rose.');
  await expect.element(content).toBeVisible();
  await expect
    .poll(() => card()?.getBoundingClientRect().top ?? 0)
    .toBeLessThan(lines[1]!.bottom + 1);
});
