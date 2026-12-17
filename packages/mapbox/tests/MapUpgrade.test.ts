/**
 * Browser tests for the hand-over between `Map`'s raster and its live map,
 * with a `mapbox-gl` stand-in that loads but paints only when told to. The
 * raster has to cover the live map until it paints, so the reader never sees
 * an empty box, and must not name the map a second time meanwhile.
 *
 * @module tests/MapUpgrade
 */

import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import Map from '../src/lib/Map.svelte';

const loaded = vi.hoisted(() => ({
  listeners: [] as (() => void)[],
  options: [] as Record<string, unknown>[],
}));

vi.mock('mapbox-gl', () => ({
  Map: class {
    constructor(options: Record<string, unknown>) {
      loaded.options.push(options);
    }
    addControl() {}
    on() {}
    off() {}
    remove() {}
    once(event: string, listener: () => void) {
      if (event === 'load') loaded.listeners.push(listener);
    }
  },
  NavigationControl: class {},
}));

const props = {
  accessToken: 'pk.test',
  style: { username: 'mapbox', styleId: 'outdoors-v12' },
  camera: { centre: { longitude: 144.963, latitude: -37.814 }, zoom: 13 },
  width: 640,
  height: 360,
  alt: 'The site’s location',
};

test('keeps the raster over the live map until it has painted', async () => {
  const screen = await render(Map, props);

  await expect.element(screen.getByRole('application')).toHaveAccessibleName(props.alt);
  // The engine is a dynamic import, which can be slow on a cold module graph.
  await expect.poll(() => loaded.listeners.length, { timeout: 10_000 }).toBe(1);
  const raster = screen.container.querySelector('img');
  expect(raster).not.toBeNull();
  expect(raster?.getAttribute('aria-hidden')).toBe('true');
  expect(screen.getByRole('img').elements()).toHaveLength(0);

  for (const listener of loaded.listeners.splice(0)) listener();

  await expect.poll(() => screen.container.querySelector('img')).toBeNull();
  await expect.element(screen.getByRole('application')).toBeInTheDocument();
});

test('loads the raster eagerly when asked', async () => {
  const screen = await render(Map, { ...props, interactive: false, eager: true });

  const image = screen.getByRole('img');
  await expect.element(image).toHaveAttribute('loading', 'eager');
  await expect.element(image).toHaveAttribute('fetchpriority', 'high');
});

test('the live map leaves the page scroll alone, with its hints from props', async () => {
  loaded.options.length = 0;
  await render(Map, {
    ...props,
    panHintLabel: 'Deux doigts pour déplacer la carte',
    zoomHintLabel: 'Ctrl + molette pour zoomer',
    zoomHintMacLabel: '⌘ + molette pour zoomer',
  });

  await expect.poll(() => loaded.options.length, { timeout: 10_000 }).toBe(1);
  expect(loaded.options[0]).toMatchObject({
    cooperativeGestures: true,
    locale: {
      'TouchPanBlocker.Message': 'Deux doigts pour déplacer la carte',
      'ScrollZoomBlocker.CtrlMessage': 'Ctrl + molette pour zoomer',
      'ScrollZoomBlocker.CmdMessage': '⌘ + molette pour zoomer',
    },
  });
  expect(loaded.options[0]).not.toHaveProperty('scrollZoom');
});
