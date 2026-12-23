/**
 * `Map` and `DynamicMap` on the real engine: MapLibre draws a style held in a
 * `data:` URL, so the suite needs no network.
 */

import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import DynamicMap from '../src/lib/DynamicMap.svelte';
import Map from '../src/lib/Map.svelte';

const style = {
  kind: 'url',
  url: `data:application/json,${encodeURIComponent(
    JSON.stringify({
      version: 8,
      sources: {},
      layers: [{ id: 'land', type: 'background', paint: { 'background-color': '#dde5d0' } }],
    }),
  )}`,
} as const;

const camera = { centre: { longitude: 144.963, latitude: -37.814 }, zoom: 13 };

const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"/>',
)}`;

const props = {
  workerUrl,
  style,
  camera,
  placeholder: picture,
  width: 640,
  height: 360,
  alt: 'The site’s location',
};

test('draws a URL style and a GeoJSON source, through the worker', async () => {
  const onSettle = vi.fn<() => void>();
  const onError = vi.fn<(error: unknown) => void>();
  const screen = await render(DynamicMap, {
    workerUrl,
    style,
    camera,
    label: 'The site’s location',
    sources: [
      {
        id: 'site',
        data: { type: 'geojson', data: { type: 'Point', coordinates: [144.963, -37.814] } },
      },
    ],
    layers: [{ id: 'site-point', source: 'site', type: 'circle' }],
    onSettle,
    onError,
  });

  await vi.waitFor(() => expect(onSettle).toHaveBeenCalled(), { timeout: 15_000 });
  expect(onError).not.toHaveBeenCalled();
  await expect
    .element(screen.getByRole('application', { name: 'The site’s location' }))
    .toBeInTheDocument();
  expect(screen.container.querySelector('canvas')).not.toBeNull();
});

test('keyboard pan moves the live map', async () => {
  const onSettle = vi.fn<() => void>();
  const onCameraChange = vi.fn<(next: typeof camera) => void>();
  const screen = await render(DynamicMap, { workerUrl, style, camera, onSettle, onCameraChange });
  await vi.waitFor(() => expect(onSettle).toHaveBeenCalled(), { timeout: 15_000 });

  const region = screen.getByRole('application', { name: 'Map', exact: true }).element();
  region.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

  await vi.waitFor(() => expect(onCameraChange).toHaveBeenCalled());
  expect(onCameraChange.mock.lastCall?.[0].centre.longitude).toBeGreaterThan(
    camera.centre.longitude,
  );
});

test('shows the picture until the live map has painted, named once', async () => {
  const screen = await render(Map, { ...props, upgrade: 'interaction' });
  await expect.element(screen.getByRole('img', { name: props.alt })).toBeVisible();

  await screen.getByRole('button', { name: 'Explore the map' }).click();

  const live = screen.getByRole('application', { name: props.alt });
  await expect.element(live).toHaveFocus();
  await expect
    .poll(() => screen.container.querySelector(`img[src^="data:image/svg"]`), { timeout: 15_000 })
    .toBeNull();
});

test('stays on the picture when it is told not to upgrade', async () => {
  const screen = await render(Map, { ...props, interactive: false });

  await expect.element(screen.getByRole('img', { name: props.alt })).toBeVisible();
  expect(screen.getByRole('application').elements()).toHaveLength(0);
});

test('localises MapLibre’s gesture hints from the props', async () => {
  const screen = await render(DynamicMap, {
    workerUrl,
    style,
    camera,
    panHintLabel: 'Deux doigts pour déplacer la carte',
  });

  await expect
    .element(screen.getByText('Deux doigts pour déplacer la carte'), { timeout: 15_000 })
    .toBeInTheDocument();
});
