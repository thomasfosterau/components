/**
 * Vite config for `@thomasfosterau/components-maplibre`: the browser unit suite
 * (the Svelte compiler + a real browser under Vitest browser mode) and the
 * `svelte-package` build that produces `dist/`.
 *
 * Modelled on packages/mapbox/vite.config.ts.
 */

import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite-plus';
import { browserSuite } from '../../scripts/browser-suite.ts';
import { companionTasks } from '../../scripts/companion-tasks.ts';

export default defineConfig({
  run: { tasks: companionTasks },

  plugins: [svelte()],

  // Pre-bundle every dependency the browser suite reaches, `maplibre-gl` included
  // (the engine imports it late): one Vite discovers mid-run reloads the page.
  optimizeDeps: {
    include: [
      '@testing-library/jest-dom/vitest',
      'clsx',
      'maplibre-gl',
      'svelte',
      'vitest-browser-svelte',
    ],
  },

  test: {
    include: ['tests/**/*.test.ts'],
    // Registers the jest-dom matchers.
    setupFiles: ['./tests/setup.ts'],
    testTimeout: 30_000,
    browser: browserSuite,
  },
});
