import { cdp } from 'vite-plus/test/browser';
type CDPSession = { send: (method: string, params: object) => Promise<unknown> };

/** `cdp()` is typed without the Playwright provider's `send`, which these suites run on. */
const playwrightSession = (session: object): session is CDPSession => 'send' in session;

/** Emulate media features in CSS and script; `[]` clears them. */
export const emulateMedia = async (features: { name: string; value: string }[]): Promise<void> => {
  const session = cdp();
  if (!playwrightSession(session)) throw new Error('This suite needs the Playwright provider');
  await session.send('Emulation.setEmulatedMedia', { features });
};

/**
 * Make `prefers-reduced-motion: reduce` match (or not), in CSS and in script.
 * Emulated rather than mocked: Svelte's shared `prefersReducedMotion` query
 * is created once, so only a real media change reaches it.
 */
export const reduceMotion = (reduce = true): Promise<void> =>
  emulateMedia([{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }]);
