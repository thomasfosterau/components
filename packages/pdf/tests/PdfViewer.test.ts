import { expect, test, vi } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import locked from './fixtures/locked.pdf?url';
import report from './fixtures/report.pdf?url';
import scan from './fixtures/scan.pdf?url';
import ViewerFixture from './fixtures/ViewerFixture.svelte';

type Screen = Awaited<ReturnType<typeof render>>;

const current = (): Element | null => document.querySelector('mark[data-current]');

const open = async (props: Record<string, unknown> = {}): Promise<Screen> => {
  const screen = await render(ViewerFixture, { src: report, ...props });
  await expect.element(screen.getByRole('group', { name: 'Page 1 of 3' })).toBeInTheDocument();
  return screen;
};

test('the viewer is a region named by the document title, with a group per page and the tagged heading', async () => {
  const screen = await open();
  await expect.element(screen.getByRole('region', { name: 'Fixture report' })).toBeInTheDocument();
  await expect.element(screen.getByRole('group', { name: 'Page 2 of 3' })).toBeInTheDocument();
  await expect.element(screen.getByRole('group', { name: 'Page 3 of 3' })).toBeInTheDocument();
  await expect
    .element(screen.getByRole('heading', { name: 'Introduction', level: 1 }))
    .toBeInTheDocument();
  await expect.element(screen.getByText('Wild garlic likes shade.')).toBeInTheDocument();
});

test('search counts the matches, Enter moves to the next, and the current one is marked', async () => {
  const screen = await open();
  const status = screen.getByRole('toolbar').getByRole('status');
  await userEvent.fill(screen.getByRole('searchbox', { name: 'Find in document' }), 'garlic');
  await expect.element(status).toHaveTextContent('1 of 4 matches');
  await expect.poll(() => current()?.textContent).toBe('garlic');

  await userEvent.keyboard('{Enter}');
  await expect.element(status).toHaveTextContent('2 of 4 matches');
  await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
  await expect.element(status).toHaveTextContent('1 of 4 matches');
  expect(document.querySelectorAll('mark').length).toBeGreaterThanOrEqual(2);

  await userEvent.fill(screen.getByRole('searchbox'), 'turnip');
  await expect.element(status).toHaveTextContent('No matches');
});

test('the page box goes to the page and focuses it; N and P move a page', async () => {
  const screen = await open();
  const box = screen.getByRole('spinbutton', { name: 'Page' });
  await userEvent.fill(box, '3');
  await userEvent.keyboard('{Enter}');
  await expect.element(screen.getByRole('group', { name: 'Page 3 of 3' })).toHaveFocus();
  await expect.element(screen.getByTestId('page')).toHaveTextContent('3');

  await userEvent.keyboard('p');
  await expect.element(screen.getByRole('group', { name: 'Page 2 of 3' })).toHaveFocus();
});

test('an internal link goes to its page', async () => {
  const screen = await open();
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
  const link = screen.getByRole('link', { name: 'Go to page 1' });
  await expect.element(link).toBeInTheDocument();
  await userEvent.click(link);
  await expect.element(screen.getByRole('group', { name: 'Page 1 of 3' })).toHaveFocus();
});

test('the text layer stays inside its page at fit-page and 200%', async () => {
  const screen = await open();
  const zoom = screen.getByRole('combobox', { name: 'Zoom' });
  for (const choice of ['page-fit', '2']) {
    await userEvent.selectOptions(zoom, choice);
    const group = screen.getByRole('group', { name: 'Page 1 of 3' });
    await expect
      .poll(() => group.element().querySelectorAll('.textLayer span:not(.markedContent)').length)
      .toBeGreaterThan(0);
    const page = group.element().getBoundingClientRect();
    const heading = screen
      .getByText('Introduction', { exact: true })
      .element()
      .getBoundingClientRect();
    expect(heading.left).toBeGreaterThanOrEqual(page.left);
    expect(heading.right).toBeLessThanOrEqual(page.right);
    expect(heading.top).toBeGreaterThanOrEqual(page.top);
  }
  const fit = screen
    .getByRole('group', { name: 'Page 1 of 3' })
    .element()
    .getBoundingClientRect().width;
  expect(fit).toBeGreaterThan(1000);
});

test('a document with no text says so', async () => {
  const screen = await render(ViewerFixture, { src: scan });
  await expect.element(screen.getByText('This document has no text layer')).toBeInTheDocument();
});

test('an encrypted document asks onPassword, again with retry after a wrong password', async () => {
  const onPassword = vi.fn<(retry: boolean) => Promise<string | undefined>>();
  onPassword.mockResolvedValueOnce('parsley').mockResolvedValueOnce('basil');
  const screen = await render(ViewerFixture, { src: locked, onPassword });
  await expect.element(screen.getByRole('group', { name: 'Page 1 of 3' })).toBeInTheDocument();
  expect(onPassword.mock.calls).toEqual([[false], [true]]);
});

test('without onPassword the viewer shows its own password form', async () => {
  const screen = await render(ViewerFixture, { src: locked });
  const field = screen.getByLabelText('Password');
  await expect.element(field).toHaveFocus();
  await userEvent.fill(field, 'parsley');
  await userEvent.keyboard('{Enter}');
  await expect
    .element(screen.getByText('That password is not right. Try again.'))
    .toBeInTheDocument();
  await userEvent.fill(screen.getByLabelText('Password'), 'basil');
  await userEvent.keyboard('{Enter}');
  await expect.element(screen.getByRole('group', { name: 'Page 1 of 3' })).toBeInTheDocument();
});

test('the sidebar lists the bookmarks and a thumbnail per page', async () => {
  const screen = await open();
  await userEvent.click(screen.getByRole('button', { name: 'Show sidebar' }));
  const outline = screen.getByRole('navigation', { name: 'Outline' });
  await userEvent.click(outline.getByRole('button', { name: 'Harvest' }));
  await expect.element(screen.getByRole('group', { name: 'Page 3 of 3' })).toHaveFocus();
  const pages = screen.getByRole('navigation', { name: 'Pages' });
  await expect
    .element(pages.getByRole('button', { name: 'Page 3 of 3' }))
    .toHaveAttribute('aria-current', 'page');
});

test('a document that fails to load reports the error', async () => {
  const onError = vi.fn<(error: Error) => void>();
  const screen = await render(ViewerFixture, { src: new Uint8Array([1, 2, 3]).buffer, onError });
  await expect
    .element(screen.getByText('This document could not be displayed'))
    .toBeInTheDocument();
  expect(onError).toHaveBeenCalledOnce();
});
