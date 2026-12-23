import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import MockupBrowser from '../../src/lib/media/MockupBrowser.svelte';

const screenshot = createRawSnippet(() => ({
  render: () =>
    '<img src="https://example.com/beds.png" alt="The garden planner, showing Bed 4" />',
}));

const live = createRawSnippet(() => ({
  render: () => '<button type="button">Water now</button>',
}));

test('shows the URL as decoration, not a control', async () => {
  const screen = await render(MockupBrowser, {
    url: 'garden.example/beds/4',
    children: screenshot,
    'data-testid': 'frame',
  });

  const frame = screen.getByTestId('frame');
  await expect.element(frame).toHaveTextContent('garden.example/beds/4');
  expect(screen.container.querySelector('input')).toBeNull();
  const toolbar = frame.element().querySelector('.mockup-browser-toolbar');
  expect(toolbar?.getAttribute('aria-hidden')).toBe('true');
  expect(toolbar?.querySelector('[tabindex], a, button, input')).toBeNull();
});

test('keeps the content accessible', async () => {
  const screen = await render(MockupBrowser, { children: screenshot });

  await expect
    .element(screen.getByRole('img', { name: 'The garden planner, showing Bed 4' }))
    .toBeInTheDocument();
});

test('leaves live content operable', async () => {
  const screen = await render(MockupBrowser, { url: 'garden.example', children: live });

  const button = screen.getByRole('button', { name: 'Water now' });
  await button.click();
  await expect.element(button).toHaveFocus();
});
