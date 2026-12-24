/**
 * Visual regression: every story tagged `vrt`, in four modes, against the
 * screenshots in `screenshots/`. CI takes those, because fonts and
 * antialiasing differ between machines (docs/CONTRIBUTING.md § Screenshots).
 */

import { fileURLToPath } from 'node:url';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { defineConfig } from 'vite-plus';
import { playwright } from 'vite-plus/test/browser-playwright';

import viteConfig from '../vite.config';

const chromium = process.env['PLAYWRIGHT_CHROMIUM_EXECUTABLE'];
const configDir = fileURLToPath(new URL('.', import.meta.url));

const modes = {
  light: { globals: { theme: 'light' }, forcedColors: 'none' },
  dark: { globals: { theme: 'dark' }, forcedColors: 'none' },
  rtl: { globals: { theme: 'light', direction: 'rtl' }, forcedColors: 'none' },
  'forced-colors': { globals: { theme: 'light' }, forcedColors: 'active' },
} as const;

const vrtProject = (mode: keyof typeof modes) => ({
  extends: true as const,
  plugins: [
    storybookTest({
      configDir,
      tags: { include: ['vrt'] },
      initialGlobals: modes[mode].globals,
    }),
  ],
  test: {
    name: `vrt-${mode}`,
    setupFiles: [`${configDir}vrt.setup.ts`],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({
        launchOptions: chromium === undefined ? {} : { executablePath: chromium },
        contextOptions: {
          forcedColors: modes[mode].forcedColors,
          reducedMotion: 'reduce' as const,
        },
      }),
      instances: [{ browser: 'chromium' as const }],
      screenshotFailures: false,
      expect: {
        toMatchScreenshot: {
          resolveScreenshotPath: ({ arg, ext }: { arg: string; ext: string }) =>
            `${configDir}screenshots/${mode}/${arg}${ext}`,
        },
      },
    },
  },
});

export default defineConfig({
  ...viteConfig,
  test: {
    testTimeout: 30_000,
    projects: [
      vrtProject('light'),
      vrtProject('dark'),
      vrtProject('rtl'),
      vrtProject('forced-colors'),
    ],
  },
});
