import { prefersReducedMotion } from 'svelte/motion';
import { expect } from 'vite-plus/test';
import { commands } from 'vite-plus/test/browser';
import type { MediaFeatures } from '../../../../scripts/browser-suite.ts';

declare module 'vitest/browser' {
  interface BrowserCommands {
    emulateMedia: (features: MediaFeatures) => Promise<void>;
  }
}

/** Emulate media features in CSS and script; `{}` clears them. */
export const emulateMedia = (features: MediaFeatures): Promise<void> =>
  commands.emulateMedia(features);

/**
 * Make `prefers-reduced-motion: reduce` match (or not), in CSS and in script.
 * Emulated rather than mocked: Svelte's shared `prefersReducedMotion` query
 * is created once, so only a real media change reaches it.
 */
export const reduceMotion = async (reduce = true): Promise<void> => {
  await emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' });
  // WebKit re-evaluates an existing query a moment later.
  await expect.poll(() => prefersReducedMotion.current).toBe(reduce);
};
