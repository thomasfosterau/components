import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import MockupWindow from '../../src/lib/media/MockupWindow.svelte';

const screenshot = createRawSnippet(() => ({
  render: () => '<img src="https://example.com/beds.png" alt="The planner, showing Bed 4" />',
}));

const live = createRawSnippet(() => ({
  render: () => '<button type="button">Water now</button>',
}));

test('keeps the content accessible', async () => {
  const screen = await render(MockupWindow, {
    children: screenshot,
    class: 'w-64',
    'data-testid': 'frame',
  });

  await expect
    .element(screen.getByRole('img', { name: 'The planner, showing Bed 4' }))
    .toBeInTheDocument();
  await expect.element(screen.getByTestId('frame')).toHaveClass('w-64');
});

test('leaves live content operable', async () => {
  const screen = await render(MockupWindow, { children: live });

  const button = screen.getByRole('button', { name: 'Water now' });
  await button.click();
  await expect.element(button).toHaveFocus();
});
