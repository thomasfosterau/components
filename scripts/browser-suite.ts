/**
 * The browser half of a Svelte package's suite: one engine per run, chosen by
 * `TEST_BROWSER` (`chromium` by default), so CI can run each engine as its own job.
 */

import type { BrowserCommand } from 'vite-plus/test/node';
import { playwright } from 'vite-plus/test/browser-playwright';

const engines = ['chromium', 'firefox', 'webkit'] as const;

const requested = process.env['TEST_BROWSER'] ?? 'chromium';
const browser = engines.find((engine) => engine === requested);
if (browser === undefined) {
  throw new Error(`TEST_BROWSER is '${requested}'; expected one of ${engines.join(', ')}`);
}

/** A preinstalled Chromium (an agent session's /opt/pw-browsers/chromium); unset, Playwright uses its own download. */
const chromium = process.env['PLAYWRIGHT_CHROMIUM_EXECUTABLE'];

export interface MediaFeatures {
  readonly reducedMotion?: 'reduce' | 'no-preference';
  readonly forcedColors?: 'active' | 'none';
  readonly media?: 'print' | 'screen';
}

/** Emulate media features in CSS and script; a feature left out goes back to the browser's own. */
const emulateMedia: BrowserCommand<[features: MediaFeatures]> = (context, features) =>
  context.page.emulateMedia({
    reducedMotion: features.reducedMotion ?? null,
    forcedColors: features.forcedColors ?? null,
    media: features.media ?? null,
  });

export const browserSuite = {
  enabled: true,
  // `TEST_HEADED=1` opens a window: headless Firefox has no WebGL on Linux.
  headless: process.env['TEST_HEADED'] !== '1',
  provider: playwright({
    launchOptions: {
      // Firefox blocks WebGL without a known GPU, which a CI runner lacks; it can draw in software.
      firefoxUserPrefs: { 'webgl.force-enabled': true },
      ...(browser === 'chromium' && chromium !== undefined && { executablePath: chromium }),
    },
  }),
  instances: [{ browser }],
  commands: { emulateMedia },
  screenshotFailures: false,
};
