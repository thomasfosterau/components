import { afterEach, expect, test, vi } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import PopoutWindowFixture from './fixtures/PopoutWindowFixture.svelte';

/** A same-origin window to stand in for the one the browser would open. */
const frameWindow = (): Window => {
  const frame = document.createElement('iframe');
  document.body.append(frame);
  const win = frame.contentWindow;
  if (win === null) throw new Error('no frame window');
  return win;
};

const stubPip = (requestWindow: () => Promise<Window>): void => {
  vi.stubGlobal('documentPictureInPicture', { requestWindow });
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  for (const frame of document.querySelectorAll('iframe')) frame.remove();
  document.documentElement.removeAttribute('data-theme');
});

const button = (win: Window, name: RegExp): HTMLButtonElement | undefined =>
  [...win.document.querySelectorAll('button')].find((b) => name.test(b.textContent));

test('pops the content out into its own window and brings it back, keeping its state', async () => {
  const win = frameWindow();
  stubPip(async () => win);
  document.documentElement.dataset.theme = 'dark';
  const screen = await render(PopoutWindowFixture);

  await userEvent.click(screen.getByRole('button', { name: 'Count (0)' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open in a separate window' }));

  await expect
    .element(screen.getByRole('status'))
    .toHaveTextContent('Showing Timer in a separate window.');
  await expect.element(screen.getByTestId('state')).toHaveTextContent('out');
  await expect.element(screen.getByRole('button', { name: /Count/ })).not.toBeInTheDocument();

  const counter = button(win, /Count/);
  expect(counter?.textContent).toBe('Count (1)');
  expect(win.document.activeElement).toBe(counter);
  expect(win.document.title).toBe('Timer');
  expect(win.document.documentElement.dataset.theme).toBe('dark');
  expect(win.document.querySelector('a')?.getAttribute('href')).toBe('/app/beds');
  expect(win.document.head.querySelectorAll('link[rel="stylesheet"], style').length).toBe(
    document.head.querySelectorAll('link[rel="stylesheet"], style').length,
  );

  counter?.click();
  await vi.waitFor(() => expect(button(win, /Count/)?.textContent).toBe('Count (2)'));

  document.documentElement.dataset.theme = 'light';
  await vi.waitFor(() => expect(win.document.documentElement.dataset.theme).toBe('light'));

  await userEvent.click(screen.getByRole('button', { name: 'Bring back' }));
  await expect.element(screen.getByRole('button', { name: 'Count (2)' })).toBeInTheDocument();
  await expect
    .element(screen.getByRole('button', { name: 'Open in a separate window' }))
    .toHaveFocus();
  expect(button(win, /Count/)).toBeUndefined();
});

test('closing the window from its own frame docks the content', async () => {
  const win = frameWindow();
  stubPip(async () => win);
  const screen = await render(PopoutWindowFixture);

  await userEvent.click(screen.getByRole('button', { name: 'Open in a separate window' }));
  await expect.element(screen.getByTestId('state')).toHaveTextContent('out');

  win.dispatchEvent(new Event('pagehide'));
  await expect.element(screen.getByRole('button', { name: 'Count (0)' })).toBeInTheDocument();
  await expect
    .element(screen.getByRole('button', { name: 'Open in a separate window' }))
    .toHaveFocus();
});

test('says so when the browser refuses the window', async () => {
  stubPip(async () => {
    throw new DOMException('no gesture', 'NotAllowedError');
  });
  const screen = await render(PopoutWindowFixture);

  await userEvent.click(screen.getByRole('button', { name: 'Open in a separate window' }));
  await expect.element(screen.getByRole('status')).toHaveTextContent(/couldn’t open/);
  await expect.element(screen.getByTestId('state')).toHaveTextContent('in');
  await expect.element(screen.getByRole('button', { name: 'Count (0)' })).toBeInTheDocument();
});

test('falls back to a popup without Document Picture-in-Picture', async () => {
  vi.stubGlobal('documentPictureInPicture', undefined);
  const win = frameWindow();
  const open = vi.spyOn(window, 'open').mockReturnValue(win);
  const screen = await render(PopoutWindowFixture);

  await userEvent.click(screen.getByRole('button', { name: 'Open in a separate window' }));
  await expect.element(screen.getByTestId('state')).toHaveTextContent('out');
  expect(open).toHaveBeenCalledWith('', '', 'popup,width=420,height=320');
  expect(button(win, /Count/)).toBeDefined();
});

test('a blocked popup is announced', async () => {
  vi.spyOn(window, 'open').mockReturnValue(null);
  const screen = await render(PopoutWindowFixture, { mode: 'popup' });

  await userEvent.click(screen.getByRole('button', { name: 'Open in a separate window' }));
  await expect.element(screen.getByRole('status')).toHaveTextContent(/Allow pop-ups/);
});

test('a popover inside opens in the popout window, and Escape closes it there', async () => {
  const win = frameWindow();
  stubPip(async () => win);
  const screen = await render(PopoutWindowFixture);
  await userEvent.click(screen.getByRole('button', { name: 'Open in a separate window' }));
  await expect.element(screen.getByTestId('state')).toHaveTextContent('out');

  // As a real press would, focus the trigger before clicking it.
  const help = button(win, /Help/);
  help?.focus();
  help?.click();
  await vi.waitFor(() => expect(win.document.body.textContent).toContain('Help text'));
  expect(document.body.textContent).not.toContain('Help text');

  win.document.activeElement?.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  );
  await vi.waitFor(() => expect(win.document.body.textContent).not.toContain('Help text'));
  expect(win.document.activeElement).toBe(help);
});
