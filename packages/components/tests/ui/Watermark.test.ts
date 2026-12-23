import { afterEach, expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import Watermark from '../../src/lib/ui/Watermark.svelte';
import { emulateMedia } from '../a11y/emulate-media.ts';
import WatermarkFixture from './fixtures/WatermarkFixture.svelte';

const children = createRawSnippet(() => ({
  render: () => '<p>Bed 4: tomatoes and basil.</p>',
}));

const markOf = (root: Element): HTMLElement => {
  const mark = root.querySelector('[data-watermark]');
  if (!(mark instanceof HTMLElement)) throw new Error('no watermark mark');
  return mark;
};

afterEach(async () => {
  await emulateMedia({});
});

test('states the status as text first, and hides the mark from assistive technology', async () => {
  const screen = await render(Watermark, { content: 'Draft', children, 'data-testid': 'w' });

  const root = screen.getByTestId('w').element();
  expect(root.firstElementChild?.textContent).toBe('Draft');
  await expect.element(screen.getByText('Draft')).toHaveClass('sr-only');
  expect(markOf(root).getAttribute('aria-hidden')).toBe('true');
});

test('reads several lines as one status, or the statusLabel when given', async () => {
  const lines = await render(Watermark, {
    content: ['Confidential', 'ada@example.org'],
    children,
  });
  await expect.element(lines.getByText('Confidential, ada@example.org')).toBeInTheDocument();
  await lines.unmount();

  const labelled = await render(Watermark, {
    content: 'SAMPLE',
    statusLabel: 'Sample certificate',
    children,
  });
  await expect.element(labelled.getByText('Sample certificate')).toBeInTheDocument();
});

test('lets links under an over-layer mark be clicked', async () => {
  const screen = await render(WatermarkFixture, { layer: 'over' });

  const mark = markOf(screen.getByTestId('watermark').element());
  expect(getComputedStyle(mark).pointerEvents).toBe('none');
  const link = screen.getByRole('link', { name: 'Open Bed 4' });
  await link.click();
  expect(location.hash).toBe('#bed-4');
});

test('keeps the mark when printing, unless print is off', async () => {
  await emulateMedia({ media: 'print' });
  const printed = await render(WatermarkFixture, {});
  const mark = markOf(printed.getByTestId('watermark').element());
  expect(getComputedStyle(mark).display).not.toBe('none');
  expect(getComputedStyle(mark).maskImage).toContain('data:image/svg+xml');
  await printed.unmount();

  const unprinted = await render(WatermarkFixture, { print: false });
  expect(getComputedStyle(markOf(unprinted.getByTestId('watermark').element())).display).toBe(
    'none',
  );
});

/** A CSS colour as sRGB channels in 0–1, resolved by drawing it. */
const rgbOf = (colour: string): readonly [number, number, number] => {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('no 2D context');
  context.fillStyle = colour;
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
};

const linear = (c: number): number => (c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

const luminance = ([r, g, b]: readonly [number, number, number]): number => {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
};

const contrast = (
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number => {
  const [light, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
};

for (const theme of ['light', 'dark'] as const) {
  for (const layer of ['under', 'over'] as const) {
    test(`content keeps 4.5:1 contrast over a ${layer} mark in the ${theme} theme`, async () => {
      const screen = await render(WatermarkFixture, { theme, layer });

      const text = rgbOf(getComputedStyle(screen.getByTestId('text').element()).color);
      const surface = rgbOf(
        getComputedStyle(screen.getByTestId('surface').element()).backgroundColor,
      );
      const mark = markOf(screen.getByTestId('watermark').element());
      const markStyle = getComputedStyle(mark);
      const ink = rgbOf(markStyle.backgroundColor);
      const alpha = Number(markStyle.opacity);
      // The mark's own colour over the surface, where the mark is drawn.
      const blend = (i: 0 | 1 | 2): number => surface[i] * (1 - alpha) + ink[i] * alpha;
      const marked = [blend(0), blend(1), blend(2)] as const;

      expect(contrast(text, marked)).toBeGreaterThanOrEqual(4.5);
    });
  }
}
