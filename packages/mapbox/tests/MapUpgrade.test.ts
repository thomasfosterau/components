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
import DynamicMap from '../src/lib/DynamicMap.svelte';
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
    on(event: string, listener: () => void) {
      if (event === 'load') loaded.listeners.push(listener);
    }
    off() {}
    remove() {}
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
  await expect.element(screen.getByRole('application')).toHaveAttribute('tabindex', '0');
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

test('moves focus to the live region after an explore press', async () => {
  loaded.options.length = 0;
  loaded.listeners.length = 0;
  const screen = await render(Map, { ...props, upgrade: 'interaction' });

  // A picture that fails to load changes size, moving the button from under a click.
  await expect.poll(() => screen.container.querySelector('img')?.complete).toBe(true);
  await screen.getByRole('button', { name: 'Explore the map' }).click();

  await expect.element(screen.getByRole('application')).toHaveFocus();
  await expect.poll(() => loaded.options.length, { timeout: 10_000 }).toBe(1);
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
    keyboard: false,
    style: 'mapbox://styles/mapbox/outdoors-v12',
    locale: {
      'TouchPanBlocker.Message': 'Deux doigts pour déplacer la carte',
      'ScrollZoomBlocker.CtrlMessage': 'Ctrl + molette pour zoomer',
      'ScrollZoomBlocker.CmdMessage': '⌘ + molette pour zoomer',
    },
  });
  expect(loaded.options[0]).not.toHaveProperty('scrollZoom');
});

test('accepts the engine-neutral style form', async () => {
  loaded.options.length = 0;
  await render(DynamicMap, {
    accessToken: props.accessToken,
    style: { kind: 'url', url: 'https://example.test/style.json' },
    camera: props.camera,
  });

  await expect.poll(() => loaded.options.length, { timeout: 10_000 }).toBe(1);
  expect(loaded.options[0]).toMatchObject({ style: 'https://example.test/style.json' });
});
