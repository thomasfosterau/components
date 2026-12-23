import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import type { Meta, StoryObj } from '@storybook/sveltekit';
import DynamicMap from '../lib/DynamicMap.svelte';
import { camera, style } from './style.ts';

/** MapLibre needs no token, so these stories draw a real map: a small style in a `data:` URL. */
const meta = {
  title: 'Maps/MapLibre/DynamicMap',
  component: DynamicMap,
  tags: ['autodocs'],
  args: { workerUrl, style, camera, height: 360, label: 'The site’s location' },
} satisfies Meta<typeof DynamicMap>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Live: Story = {};

export const WithAPoint: Story = {
  args: {
    sources: [
      {
        id: 'site',
        data: { type: 'geojson', data: { type: 'Point', coordinates: [144.963, -37.814] } },
      },
    ],
    layers: [
      {
        id: 'site-point',
        source: 'site',
        type: 'circle',
        paint: { 'circle-radius': 10, 'circle-color': '#b3261e' },
      },
    ],
  },
};
