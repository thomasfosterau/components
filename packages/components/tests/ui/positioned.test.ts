import { afterEach, expect, test, vi } from 'vite-plus/test';
import {
  measuredPlacement,
  positionArea,
  positioned,
  sideOf,
  type PositionedOptions,
} from '../../src/lib/ui/positioned.ts';

const frame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));

const cleanups: (() => void)[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  for (const cleanup of cleanups.splice(0)) cleanup();
  document.body.replaceChildren();
});

/** A fixed anchor at `place` and a 200 × 120 popup positioned against it. */
async function mount(
  place: Partial<Record<'top' | 'left' | 'right' | 'bottom', string>>,
  options: Partial<PositionedOptions> = {},
  parent: HTMLElement = document.body,
) {
  const anchor = document.createElement('button');
  anchor.textContent = 'Anchor';
  Object.assign(anchor.style, { position: 'fixed', width: '80px', height: '30px', ...place });
  parent.append(anchor);
  const popup = document.createElement('div');
  Object.assign(popup.style, { width: '200px', height: '120px' });
  document.body.append(popup);
  const cleanup = positioned({ anchor: () => anchor, ...options })(popup);
  if (cleanup) cleanups.push(cleanup);
  await frame();
  await frame();
  return { anchor, popup, a: anchor.getBoundingClientRect(), p: popup.getBoundingClientRect() };
}

test('by default the popup sits below the anchor, lined up with its start edge', async () => {
  const { popup, a, p } = await mount({ top: '40px', left: '40px' });

  expect(p.top).toBeCloseTo(a.bottom + 4, 0);
  expect(p.left).toBeCloseTo(a.left, 0);
  expect(popup.dataset['side']).toBe('bottom');
});

test('it flips above an anchor at the bottom of the viewport', async () => {
  const { popup, a, p } = await mount({ bottom: '10px', left: '40px' });

  expect(p.bottom).toBeLessThanOrEqual(a.top);
  expect(popup.dataset['side']).toBe('top');
});

test('it shifts to end at the anchor’s end edge when start-aligned would overflow', async () => {
  const { a, p } = await mount({ top: '40px', right: '10px' });

  expect(p.right).toBeLessThanOrEqual(innerWidth);
  expect(p.right).toBeCloseTo(a.right, 0);
  expect(p.top).toBeGreaterThanOrEqual(a.bottom);
});

test('side and align place it to the right, centred', async () => {
  const { popup, a, p } = await mount(
    { top: '200px', left: '40px' },
    { side: 'right', align: 'center', offset: 8 },
  );

  expect(p.left).toBeCloseTo(a.right + 8, 0);
  expect((p.top + p.bottom) / 2).toBeCloseTo((a.top + a.bottom) / 2, 0);
  expect(popup.dataset['side']).toBe('right');
});

test('data-anchor-hidden marks a popup whose anchor scrolled out of view', async () => {
  const scroller = document.createElement('div');
  Object.assign(scroller.style, { height: '100px', overflow: 'auto', position: 'relative' });
  const spacer = document.createElement('div');
  spacer.style.height = '1000px';
  scroller.append(spacer);
  document.body.append(scroller);
  const anchor = document.createElement('button');
  anchor.textContent = 'Anchor';
  spacer.prepend(anchor);
  const popup = document.createElement('div');
  document.body.append(popup);
  const cleanup = positioned({ anchor: () => anchor })(popup);
  if (cleanup) cleanups.push(cleanup);

  await expect.poll(() => popup.hasAttribute('data-anchor-hidden')).toBe(false);
  scroller.scrollTop = 500;
  await expect.poll(() => popup.hasAttribute('data-anchor-hidden')).toBe(true);
});

test('cleanup takes only its own name off the anchor', async () => {
  const anchor = document.createElement('button');
  anchor.style.setProperty('anchor-name', '--theirs');
  document.body.append(anchor);
  const popup = document.createElement('div');
  document.body.append(popup);

  const cleanup = positioned({ anchor: () => anchor })(popup);
  expect(anchor.style.getPropertyValue('anchor-name')).toMatch(/^--theirs, --positioned-\d+$/u);
  cleanup?.();
  expect(anchor.style.getPropertyValue('anchor-name')).toBe('--theirs');
});

test('positionArea and sideOf', () => {
  expect(positionArea('bottom', 'start')).toBe('bottom span-right');
  expect(positionArea('left', 'end')).toBe('left span-top');
  expect(positionArea('top', 'center')).toBe('top');
  const anchor = new DOMRect(100, 100, 50, 20);
  expect(sideOf(new DOMRect(100, 124, 50, 50), anchor)).toBe('bottom');
  expect(sideOf(new DOMRect(40, 100, 50, 20), anchor)).toBe('left');
});

test('collisionPadding keeps the popup off the viewport’s edge, and alignOffset moves it along', async () => {
  const centred = await mount(
    { top: '40px', left: '10px' },
    { align: 'center', collisionPadding: 8 },
  );
  expect(centred.p.left).toBeCloseTo(8, 0);
  expect(centred.p.top).toBeCloseTo(centred.a.bottom + 4, 0);

  const moved = await mount({ top: '40px', left: '40px' }, { alignOffset: 12 });
  expect(moved.p.left).toBeCloseTo(moved.a.left + 12, 0);
});

test('avoidCollisions: false keeps the side it was given', async () => {
  const { a, p } = await mount({ bottom: '10px', left: '40px' }, { avoidCollisions: false });

  expect(p.top).toBeCloseTo(a.bottom + 4, 0);
});

test('without CSS anchor positioning, it measures the same place', async () => {
  vi.spyOn(CSS, 'supports').mockReturnValue(false);

  const below = await mount(
    { top: '40px', left: '10px' },
    { align: 'center', collisionPadding: 8, offset: 6 },
  );
  expect(below.p.top).toBeCloseTo(below.a.bottom + 6, 0);
  expect(below.p.left).toBeCloseTo(8, 0);

  const flipped = await mount({ bottom: '10px', left: '40px' });
  expect(flipped.p.bottom).toBeCloseTo(flipped.a.top - 4, 0);
  expect(flipped.popup.dataset['side']).toBe('top');
});

test('measuredPlacement on each side, and where neither side fits', () => {
  const anchor = new DOMRect(100, 100, 50, 20);
  const popup = { width: 80, height: 40 };
  const viewport = { width: 400, height: 300 };
  const at = (options: Partial<PositionedOptions>, view = viewport) =>
    measuredPlacement({ anchor: () => null, offset: 5, ...options }, anchor, popup, view);

  expect(at({ side: 'right', align: 'center' })).toEqual({ left: 155, top: 90 });
  expect(at({ side: 'left', align: 'end' })).toEqual({ left: 15, top: 80 });
  expect(at({ side: 'top', align: 'end', alignOffset: 10 })).toEqual({ left: 60, top: 55 });
  // No room on either side: it stays on the one asked for.
  expect(at({ side: 'left' }, { width: 160, height: 300 })).toEqual({ left: 15, top: 100 });
  expect(
    measuredPlacement(
      { anchor: () => null, side: 'left', offset: 5 },
      anchor,
      { width: 200, height: 40 },
      { width: 200, height: 300 },
    ),
  ).toEqual({ left: -105, top: 100 });
});
