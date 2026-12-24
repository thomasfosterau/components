/**
 * Vite config for `@thomasfosterau/components-pdf`: the browser unit suite
 * (the Svelte compiler + a real browser under Vitest browser mode) and the
 * `svelte-package` build that produces `dist/`.
 *
 * Its tasks are the companion packages' shared ones (scripts/companion-tasks.ts).
 */

import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite-plus';
import { browserSuite } from '../../scripts/browser-suite.ts';
import { companionTasks } from '../../scripts/companion-tasks.ts';

export default defineConfig({
  run: { tasks: companionTasks },

  plugins: [svelte()],

  // Pre-bundle every dependency the browser suite reaches, `pdfjs-dist` included
  // (the viewer imports it only when a document opens): one Vite discovers
  // mid-run reloads the page.
  optimizeDeps: {
    include: [
      '@testing-library/jest-dom/vitest',
      'clsx',
      'pdfjs-dist',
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
