import { expect, test } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import DynamicMap from '../../src/lib/maps/DynamicMap.svelte';
import { createTestMapEngine, TestMapEngine } from '../../src/lib/testing/index.ts';

const camera = { centre: { longitude: 144.963, latitude: -37.814 }, zoom: 13 };
const style = { kind: 'url', url: 'https://example.test/style.json' } as const;

class UnavailableEngine extends TestMapEngine {
  override create(): void {
    throw new Error('WebGL unavailable');
  }
}

test('creates the supplied engine on the named application region', async () => {
  const engine = createTestMapEngine();
  let settled = 0;
  const screen = await render(DynamicMap, {
    engine,
    style,
    camera,
    label: 'The site’s location',
    onSettle: () => settled++,
  });

  const region = screen.getByRole('application');
  await expect.element(region).toHaveAccessibleName('The site’s location');
  await expect.poll(() => settled).toBe(1);
  expect(engine.element).toBe(region.elements()[0]);
  expect(engine.options?.style).toEqual(style);
  expect(engine.options?.camera).toEqual(camera);
});

test('pans and zooms from the keyboard through the engine', async () => {
  const engine = createTestMapEngine();
  const screen = await render(DynamicMap, { engine, style, camera });
  const region = screen.getByRole('application');
  await expect.poll(() => engine.options !== undefined).toBe(true);
  await region.click();

  await userEvent.keyboard('{ArrowLeft}');
  await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
  await userEvent.keyboard('+');
  await userEvent.keyboard('-');

  await expect.poll(() => engine.calls.some((call) => call.type === 'zoomBy')).toBe(true);
  expect(engine.calls).toContainEqual({ type: 'panBy', x: -40, y: 0 });
  expect(engine.calls).toContainEqual({ type: 'panBy', x: 0, y: 160 });
  expect(engine.calls).toContainEqual({ type: 'zoomBy', delta: 1 });
  expect(engine.calls).toContainEqual({ type: 'zoomBy', delta: -1 });
});

test('reports camera events and destroys the engine on unmount', async () => {
  const engine = createTestMapEngine();
  const cameras: unknown[] = [];
  const screen = await render(DynamicMap, {
    engine,
    style,
    camera,
    onCameraChange: (next) => cameras.push(next),
  });
  await expect.poll(() => engine.options !== undefined).toBe(true);
  const next = { ...camera, zoom: 14 };

  engine.emit({ type: 'camera', camera: next });

  expect(cameras).toEqual([next]);
  await screen.unmount();
  expect(engine.snapshot().destroyed).toBe(true);
});

test('replaces the region with the non-visual alternative when creation fails', async () => {
  const engine = new UnavailableEngine();
  let settled = 0;
  const errors: unknown[] = [];
  const screen = await render(DynamicMap, {
    engine,
    style,
    camera,
    unavailableLabel: 'La carte n’a pas pu être chargée.',
    onSettle: () => settled++,
    onError: (error) => errors.push(error),
  });

  await expect.element(screen.getByText('La carte n’a pas pu être chargée.')).toBeInTheDocument();
  expect(screen.getByRole('application').elements()).toHaveLength(0);
  expect(settled).toBe(1);
  expect(errors).toHaveLength(1);
});
