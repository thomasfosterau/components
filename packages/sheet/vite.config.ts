/**
 * Vite config for `@thomasfosterau/components-sheet`: the browser unit suite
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

  // Pre-bundle every dependency the browser suite reaches: one Vite discovers
  // mid-run reloads the page.
  optimizeDeps: {
    include: [
      '@testing-library/jest-dom/vitest',
      '@thomasfosterau/effect-document',
      '@thomasfosterau/effect-document/ooxml/xlsx',
      'clsx',
      'effect/Array',
      'effect/Effect',
      'effect/HashSet',
      'effect/Match',
      'effect/Option',
      'effect/Predicate',
      'effect/Record',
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
