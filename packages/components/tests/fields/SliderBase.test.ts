/**
 * `SliderBase` — the pointer engine under `Slider`, `ColorEditor` and
 * `ImageCompare`: a press picks up the nearest thumb, a drag past the other
 * thumb swaps them and hands over focus, and pointer-up commits once.
 */

import { page } from 'vite-plus/test/browser';
import { beforeEach, expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import SliderBaseFixture from './fixtures/SliderBaseFixture.svelte';
import { instanceOf } from '../dom.ts';

// Firefox won't capture a pointer that isn't really down.
beforeEach(() => {
  const capture = vi.spyOn(HTMLElement.prototype, 'setPointerCapture').mockReturnValue();
  return () => capture.mockRestore();
});

/** Dispatch a pointer event at `fraction` of the track's width. */
function pointer(track: HTMLElement, type: string, fraction: number): void {
  const rect = track.getBoundingClientRect();
  track.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      button: 0,
      clientX: rect.left + rect.width * fraction,
      clientY: rect.top + rect.height / 2,
    }),
  );
}

function trackOf(): HTMLElement {
  const thumb = instanceOf(page.getByRole('slider', { name: 'Low' }).element(), HTMLElement);
  return instanceOf(thumb.parentElement, HTMLElement);
}

test('a press picks up the nearest thumb, focuses it, and pointer-up commits once', async () => {
  const onCommit = vi.fn<(values: readonly number[]) => void>();
  await render(SliderBaseFixture, { onCommit });

  const track = trackOf();
  pointer(track, 'pointerdown', 0.7);
  await expect.element(page.getByRole('slider', { name: 'High' })).toHaveFocus();
  await expect.element(page.getByTestId('values')).toHaveTextContent('20,70');
  pointer(track, 'pointermove', 0.8);
  pointer(track, 'pointerup', 0.8);
  await expect.element(page.getByTestId('values')).toHaveTextContent('20,80');
  expect(onCommit).toHaveBeenCalledOnce();
  expect(onCommit).toHaveBeenCalledWith([20, 80]);
});

test('swap: dragging the low thumb past the high one swaps them and moves focus', async () => {
  await render(SliderBaseFixture, {});

  const track = trackOf();
  pointer(track, 'pointerdown', 0.25);
  pointer(track, 'pointermove', 0.9);
  await expect.element(page.getByTestId('values')).toHaveTextContent('60,90');
  await expect.element(page.getByRole('slider', { name: 'High' })).toHaveFocus();
  pointer(track, 'pointerup', 0.9);
});

test('none: a dragged thumb stops at its neighbour', async () => {
  await render(SliderBaseFixture, { collision: 'none' });

  const track = trackOf();
  pointer(track, 'pointerdown', 0.25);
  pointer(track, 'pointermove', 0.9);
  pointer(track, 'pointerup', 0.9);
  await expect.element(page.getByTestId('values')).toHaveTextContent('60,60');
});
