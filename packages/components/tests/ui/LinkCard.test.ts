import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import LinkCard from '../../src/lib/ui/LinkCard.svelte';

const IMAGE = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

test('the whole card is one link named by its title and described by the rest', async () => {
  const screen = await render(LinkCard, {
    href: 'https://www.example.com/essays/gardens',
    title: 'On gardens',
    description: 'Why the walled garden keeps coming back.',
    siteName: 'Example Essays',
    image: IMAGE,
  });

  const links = screen.getByRole('link').all();
  expect(links).toHaveLength(1);
  const link = screen.getByRole('link');
  await expect.element(link).toHaveAccessibleName('On gardens');
  await expect
    .element(link)
    .toHaveAccessibleDescription('Why the walled garden keeps coming back. Example Essays');
  await expect.element(link).toHaveAttribute('href', 'https://www.example.com/essays/gardens');
  await expect.element(link).toHaveAttribute('rel', 'nofollow');
  await expect.element(link).not.toHaveAttribute('target');
  // Decorative: the title already names the link.
  await expect.element(link.element().querySelector('img')!).toHaveAttribute('alt', '');
  await expect.element(link.element().querySelector('img')!).toHaveAttribute('loading', 'lazy');
});

test('without metadata it falls back to the host and path', async () => {
  const screen = await render(LinkCard, { href: 'https://www.example.com/a/b' });

  const link = screen.getByRole('link');
  await expect.element(link).toHaveAccessibleName('example.com/a/b');
  await expect.element(link).toHaveAccessibleDescription('example.com');
  expect(link.element().querySelector('img')).toBeNull();
});

test('a new tab is announced and carries noreferrer', async () => {
  const screen = await render(LinkCard, {
    href: 'https://example.com/',
    title: 'Example',
    newTab: true,
    untrusted: false,
  });

  const link = screen.getByRole('link');
  await expect.element(link).toHaveAccessibleName('Example (opens in a new tab)');
  await expect.element(link).toHaveAttribute('target', '_blank');
  await expect.element(link).toHaveAttribute('rel', 'noreferrer');
});

test('an unsafe href leaves the card without a link', async () => {
  const screen = await render(LinkCard, {
    href: 'javascript:alert(1)',
    title: 'Not a link',
  });

  expect(screen.getByRole('link').elements()).toHaveLength(0);
  await expect.element(screen.getByText('Not a link')).toBeVisible();
});
