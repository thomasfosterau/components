import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import type { Meta, StoryObj } from '@storybook/sveltekit';
import Map from '../lib/Map.svelte';
import { camera, style } from './style.ts';

const placeholder = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#dde5d0"/><path d="M0 120h640M0 240h640M160 0v360M320 0v360M480 0v360" stroke="#fff" stroke-width="12"/></svg>',
)}`;

/** The app's own picture of the map first, then the live map in its place. */
const meta = {
  title: 'Maps/MapLibre/Map',
  component: Map,
  tags: ['autodocs'],
  args: {
    workerUrl,
    style,
    camera,
    placeholder,
    width: 640,
    height: 360,
    alt: 'The site’s location',
  },
} satisfies Meta<typeof Map>;

export default meta;
type Story = StoryObj<typeof meta>;

export const UpgradesOnHydration: Story = {};

/** Waits for the reader: the explore button over the picture swaps in the live map. */
export const UpgradesOnInteraction: Story = { args: { upgrade: 'interaction' } };

/** Pinned to the picture, for a thumbnail or a print view. */
export const PictureOnly: Story = { args: { interactive: false } };
