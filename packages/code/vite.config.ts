/**
 * Vite config for `@thomasfosterau/components-code`: the browser unit suite
 * (the Svelte compiler + a real browser under Vitest browser mode) and the
 * `svelte-package` build that produces `dist/`.
 *
 * Modelled on packages/maplibre/vite.config.ts.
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
      '@codemirror/autocomplete',
      '@codemirror/commands',
      '@codemirror/lang-css',
      '@codemirror/lang-json',
      '@codemirror/lang-markdown',
      '@codemirror/lang-sql',
      '@codemirror/lang-yaml',
      '@codemirror/language',
      '@codemirror/lint',
      '@codemirror/merge',
      '@codemirror/search',
      '@codemirror/state',
      '@codemirror/view',
      '@lezer/highlight',
      '@testing-library/jest-dom/vitest',
      'clsx',
      'svelte',
      'vitest-browser-svelte',
    ],
  },

  // Two projects, as in packages/components: `browser` runs every `*.test.ts`,
  // and `ssr` runs `*.ssr.test.ts` under Node, where the Svelte plugin compiles
  // components for the server.
  test: {
    testTimeout: 30_000,
    projects: [
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['tests/**/*.test.ts'],
          exclude: ['tests/**/*.ssr.test.ts', '**/node_modules/**'],
          // Registers the jest-dom matchers.
          setupFiles: ['./tests/setup.ts'],
          browser: browserSuite,
        },
      },
      {
        extends: true,
        test: { name: 'ssr', include: ['tests/**/*.ssr.test.ts'], environment: 'node' },
      },
    ],
  },
});
