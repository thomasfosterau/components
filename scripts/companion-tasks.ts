/**
 * The `vp run` tasks a companion Svelte package shares: sync, build, publint,
 * check and the browser suite. A package's `vite.config.ts` spreads them into
 * `run.tasks`.
 */

import { svelteCheck } from './svelte-check.ts';

/**
 * Input fingerprint for this package's cached tasks: everything the task can
 * read, minus `node_modules`, plus the lockfile — so a dependency bump busts
 * the cache and a `touch` does not.
 */
const cacheInputs = [
  { auto: true },
  '!node_modules/**',
  { pattern: '!node_modules/**', base: 'workspace' as const },
  { pattern: 'pnpm-lock.yaml', base: 'workspace' as const },
];

export const companionTasks = {
  // The packed tarball's manifest (`exports`, `files`, conditions), as
  // publint reads it; strict, so its warnings fail.
  publint: {
    command: 'publint --pack pnpm --strict',
    dependsOn: ['build'],
    cache: false,
  },
  // `svelte-kit sync` generates this package's ambient types. Both
  // `svelte-package` and `svelte-check` need it to have run.
  sync: { command: 'svelte-kit sync', cache: false },
  // The published artifact.
  build: {
    command: 'svelte-package',
    dependsOn: ['sync'],
    cache: {
      output: ['dist/**'],
    },
  },
  // Type-checks `src/` (stories included) and `tests/`.
  check: {
    command: svelteCheck('tsconfig.json'),
    dependsOn: [
      { task: 'check', from: ['dependencies', 'devDependencies'] },
      { task: 'build', from: ['dependencies', 'devDependencies'] },
      'sync',
    ],
    cache: {
      input: cacheInputs,
      output: [],
    },
  },
  // Playwright reads `PLAYWRIGHT_BROWSERS_PATH` from the environment; the
  // root's `browser:install` installs the Chromium it expects.
  'test:unit': {
    command: 'vp test run tests',
    dependsOn: [
      'sync',
      { task: 'build', from: ['dependencies', 'devDependencies'] },
      '@thomasfosterau/monorepo#browser:install',
    ],
    cache: {
      env: [
        'VITEST_MAX_WORKERS',
        'NODE_OPTIONS',
        'TEST_BROWSER',
        'TEST_HEADED',
        'PLAYWRIGHT_BROWSERS_PATH',
        'PLAYWRIGHT_CHROMIUM_EXECUTABLE',
      ],
      untrackedEnv: ['DISPLAY', 'XAUTHORITY'],
      input: cacheInputs,
      output: [],
    },
  },
};
