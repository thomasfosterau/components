import { afterEach, beforeAll, expect } from 'vite-plus/test';
import { page, userEvent } from 'vite-plus/test/browser';

interface StoryUnderTest {
  readonly id: string;
  readonly parameters: {
    /** `press` names a button to press first, for a story whose subject is a popup. */
    readonly vrt?: { readonly press?: string };
  };
}

declare module 'vite-plus/test' {
  interface TestContext {
    /** Set by Storybook's Vitest addon. */
    story?: StoryUnderTest;
  }
}

beforeAll(() => {
  // The whole viewport, so that a popup is in the picture, with Storybook's own padding.
  Object.assign(document.body.style, { minHeight: '100vh', padding: '1rem' });
  // Playwright hides the caret, but not in forced colours, where it would blink in some pictures.
  const style = document.createElement('style');
  style.textContent = '* { caret-animation: manual !important; }';
  document.head.append(style);
});

// The story is still mounted here: Storybook clears it when the next one runs.
afterEach(async ({ story }) => {
  if (story === undefined) return;
  const press = story.parameters.vrt?.press;
  if (press !== undefined) await page.getByRole('button', { name: press }).click();
  // Off the story: the pointer stays where the last test left it.
  await userEvent.hover(document.documentElement, { position: { x: 1, y: 1 }, force: true });
  await document.fonts.ready;
  // oxlint-disable-next-line vitest/no-standalone-expect -- the story is the test; this ends it.
  await expect.element(page.elementLocator(document.body)).toMatchScreenshot(story.id);
});
