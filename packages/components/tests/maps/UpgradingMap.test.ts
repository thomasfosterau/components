import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import { createTestMapEngine, TestMapEngine } from '../../src/lib/testing/index.ts';
import UpgradingMapFixture from './fixtures/UpgradingMapFixture.svelte';

/** An engine that paints only when told to. */
class HeldEngine extends TestMapEngine {
  #held = true;

  override emit(event: Parameters<TestMapEngine['emit']>[0]): void {
    if (event.type === 'load' && this.#held) return;
    super.emit(event);
  }

  paint(): void {
    this.#held = false;
    this.emit({ type: 'load' });
  }
}

test('keeps the picture over the live map until it paints, and names the map once', async () => {
  const engine = new HeldEngine();
  const screen = await render(UpgradingMapFixture, { engine });

  await expect.element(screen.getByRole('application', { name: 'The site' })).toBeInTheDocument();
  await expect.poll(() => engine.options !== undefined).toBe(true);
  expect(screen.container.querySelector('img')?.getAttribute('aria-hidden')).toBe('true');
  expect(screen.getByRole('img').elements()).toHaveLength(0);

  engine.paint();
  await expect.poll(() => screen.container.querySelector('img')).toBeNull();
});

test('waits for the explore press, then moves focus to the live map', async () => {
  const engine = createTestMapEngine();
  const screen = await render(UpgradingMapFixture, { engine, upgrade: 'interaction' });

  await expect.element(screen.getByRole('img', { name: 'The site' })).toBeInTheDocument();
  expect(engine.options).toBeUndefined();

  await screen.getByRole('button', { name: 'Explore the map' }).click();
  await expect.element(screen.getByRole('application', { name: 'The site' })).toHaveFocus();
});
