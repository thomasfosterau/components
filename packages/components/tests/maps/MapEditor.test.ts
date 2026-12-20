/**
 * Browser tests for `MapEditor`: which gesture means which edit, and the
 * contract that makes one drag one undo.
 *
 * The geometry itself is pinned without a browser in `./shapes.test.ts`; what
 * is here is the wiring, which only a real pointer can exercise. Every gesture
 * below is Chromium's own input at a chosen point on the surface (see
 * `../canvas/pointer.ts`), so a mistake in how the editor measures its own
 * surface fails these — which a dispatched event carrying a spec-chosen
 * `clientX` could not.
 *
 * The fixture plays the owning page: it accepts each report, hands back a new
 * document, and keeps the undo stack the editor deliberately does not.
 *
 * @module tests/MapEditor
 */

import { expect, test } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import { altPress, doublePress, drag, press } from '../canvas/pointer.ts';
import { instanceOf } from '../dom.ts';
import MapEditorFixture from './fixtures/MapEditorFixture.svelte';

/**
 * The fixture's two 40-unit squares sit at (20,20) and (220,20), so `near`'s
 * corners are (20,20) (60,20) (60,60) (20,60) and its edge midpoints are
 * (40,20) (60,40) (40,60) (20,40). Everything past x=100 and y=100 is empty.
 *
 * The two handle targets are aimed a couple of units INSIDE the shape rather
 * than exactly on a corner or an edge. Both are still well within
 * `HANDLE_TOLERANCE`, and the offset buys the one thing an exact corner cannot
 * have: a real pointer lands on a real sub-pixel, so a press aimed at the
 * boundary falls outside the shape about half the time, and `shapeAt`'s box
 * test includes its edges exactly.
 */
const NEAR_CORNER = { x: 58, y: 22 };
const NEAR_MIDPOINT = { x: 40, y: 23 };
const INSIDE_NEAR = { x: 30, y: 30 };
const EMPTY = { x: 150, y: 150 };

/** Just enough of a render result to reach the fixture's published state. */
interface StateReader {
  getByTestId: (id: string) => { element: () => HTMLElement | SVGElement };
}

/**
 * One of the fixture's `data-*` attributes.
 *
 * `async` although the read itself is synchronous: awaiting it yields a
 * microtask, which is where Svelte applies the DOM update an action caused.
 */
const read = async (screen: StateReader, name: string): Promise<string> =>
  screen.getByTestId('editor-state').element().getAttribute(`data-${name}`) ?? '';

/** The `near` shape's outline, which is always the first the fixture publishes. */
const near = async (screen: StateReader): Promise<string> =>
  (await read(screen, 'outlines')).split('|')[0] ?? '';

test('names the editing surface, and the name is a prop', async () => {
  const screen = await render(MapEditorFixture);

  await expect.element(screen.getByRole('application')).toHaveAccessibleName('Plan editor');
});

test('selects the shape under the pointer, and clears the selection off it', async () => {
  const screen = await render(MapEditorFixture);
  const surface = screen.getByRole('application');

  await press(surface, INSIDE_NEAR);
  expect(await read(screen, 'selected')).toBe('near');

  await press(surface, EMPTY);
  expect(await read(screen, 'selected')).toBe('');
});

test('moves the shape it picked up, and only that one', async () => {
  const screen = await render(MapEditorFixture);

  await drag(screen.getByRole('application'), INSIDE_NEAR, { x: 60, y: 50 });

  expect(await read(screen, 'positions')).toBe('near@50,40|far@220,20');
});

test('stops moving once the pointer is up', async () => {
  const screen = await render(MapEditorFixture);
  const surface = screen.getByRole('application');

  await drag(surface, INSIDE_NEAR, { x: 60, y: 50 });
  await userEvent.hover(surface);

  expect(await read(screen, 'positions')).toBe('near@50,40|far@220,20');
});

test('moves nothing when the drag started on empty canvas', async () => {
  const screen = await render(MapEditorFixture);

  await drag(screen.getByRole('application'), EMPTY, { x: 170, y: 170 });

  expect(await read(screen, 'positions')).toBe('near@20,20|far@220,20');
});

test('selects a locked shape but refuses to move it', async () => {
  const screen = await render(MapEditorFixture, { locked: true });

  await drag(screen.getByRole('application'), INSIDE_NEAR, { x: 80, y: 80 });

  expect(await read(screen, 'selected')).toBe('near');
  expect(await read(screen, 'positions')).toBe('near@20,20|far@220,20');
});

test('does not select while the pan tool is in hand', async () => {
  const screen = await render(MapEditorFixture, { tool: 'pan' });

  await press(screen.getByRole('application'), INSIDE_NEAR);

  expect(await read(screen, 'selected')).toBe('');
});

test('drags a vertex rather than the whole shape', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });

  await drag(screen.getByRole('application'), NEAR_CORNER, { x: 80, y: 30 });

  expect(await near(screen)).toBe('near:0,0 62,8 40,40 0,40');
  // The shape itself has not moved; only its corner has.
  expect(await read(screen, 'positions')).toBe('near@20,20|far@220,20');
});

test('only offers handles on a shape that is selected', async () => {
  const screen = await render(MapEditorFixture);

  await drag(screen.getByRole('application'), NEAR_CORNER, { x: 80, y: 30 });

  // The press picked the shape (its box covers its own corner) and dragged the
  // whole thing rather than reshaping it.
  expect(await near(screen)).toBe('near:0,0 40,0 40,40 0,40');
  expect(await read(screen, 'positions')).toBe('near@42,28|far@220,20');
});

test('splits an edge when its midpoint handle is dragged, and the new vertex follows', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });

  await drag(screen.getByRole('application'), NEAR_MIDPOINT, { x: 45, y: 10 });

  expect(await near(screen)).toBe('near:0,0 25,-10 40,0 40,40 0,40');
});

test('removes a vertex on an alt-click, and refuses below three', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  const surface = screen.getByRole('application');

  await altPress(surface, NEAR_CORNER);
  expect(await near(screen)).toBe('near:0,0 40,40 0,40');

  await altPress(surface, { x: 20, y: 20 });
  expect(await near(screen)).toBe('near:0,0 40,40 0,40');
});

test('leaves a locked shape’s vertices alone', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'], locked: true });

  await drag(screen.getByRole('application'), NEAR_CORNER, { x: 80, y: 30 });

  expect(await near(screen)).toBe('near:0,0 40,0 40,40 0,40');
});

test('draws nothing when the page offers no defaults for a new shape', async () => {
  const screen = await render(MapEditorFixture, { tool: 'draw-polygon' });

  await press(screen.getByRole('application'), { x: 20, y: 120 });

  expect(await read(screen, 'kinds')).toBe('near:polygon|far:polygon');
});

test('places a vertex per press and finishes on a double-click, with no doubled corner', async () => {
  const screen = await render(MapEditorFixture, { tool: 'draw-polygon', drawable: true });
  const surface = screen.getByRole('application');

  await press(surface, { x: 20, y: 120 });
  await press(surface, { x: 70, y: 120 });
  await press(surface, { x: 70, y: 170 });
  // A real double-click is two clicks: the first places the fourth corner, the
  // second carries `detail > 1` and finishes. The corner is placed ONCE — the
  // duplicate this guards against is what a naive reading of `detail` produces.
  await doublePress(surface, { x: 20, y: 170 });

  expect(await read(screen, 'kinds')).toBe('near:polygon|far:polygon|drawn-1:polygon');
  expect((await read(screen, 'outlines')).split('|')[2]).toBe('drawn-1:0,0 50,0 50,50 0,50');
});

test('closes an outline by pressing its first vertex again', async () => {
  const screen = await render(MapEditorFixture, { tool: 'draw-line', drawable: true });
  const surface = screen.getByRole('application');

  await press(surface, { x: 20, y: 120 });
  await press(surface, { x: 70, y: 120 });
  await press(surface, { x: 20, y: 120 });

  expect(await read(screen, 'kinds')).toBe('near:polygon|far:polygon|drawn-1:line');
  expect((await read(screen, 'outlines')).split('|')[2]).toBe('drawn-1:0,0 50,0');
});

test('discards an outline too short to be one rather than leaving a stub in the plan', async () => {
  const screen = await render(MapEditorFixture, { tool: 'draw-polygon', drawable: true });
  const surface = screen.getByRole('application');

  await press(surface, { x: 20, y: 120 });
  // Two corners and a finish: not a polygon, so it goes.
  await doublePress(surface, { x: 70, y: 120 });

  expect(await read(screen, 'kinds')).toBe('near:polygon|far:polygon');
});

test('records one history entry per drag, however many moves it took', async () => {
  const screen = await render(MapEditorFixture);

  await drag(screen.getByRole('application'), INSIDE_NEAR, { x: 60, y: 50 });

  expect(await read(screen, 'history')).toBe('1/0');
  expect(await read(screen, 'positions')).toBe('near@50,40|far@220,20');
});

test('records nothing for a press that never moved anything', async () => {
  const screen = await render(MapEditorFixture);

  await press(screen.getByRole('application'), INSIDE_NEAR);

  expect(await read(screen, 'history')).toBe('0/0');
});

test('walks a drag back and forward again', async () => {
  const screen = await render(MapEditorFixture);

  await drag(screen.getByRole('application'), INSIDE_NEAR, { x: 60, y: 50 });

  await screen.getByRole('button', { name: 'Undo' }).click();
  expect(await read(screen, 'positions')).toBe('near@20,20|far@220,20');
  expect(await read(screen, 'history')).toBe('0/1');

  await screen.getByRole('button', { name: 'Redo' }).click();
  expect(await read(screen, 'positions')).toBe('near@50,40|far@220,20');
  expect(await read(screen, 'history')).toBe('1/0');
});

test('takes an inserted vertex and its drag back as ONE step', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });

  await drag(screen.getByRole('application'), NEAR_MIDPOINT, { x: 45, y: 10 });
  expect(await read(screen, 'history')).toBe('1/0');

  await screen.getByRole('button', { name: 'Undo' }).click();
  expect(await near(screen)).toBe('near:0,0 40,0 40,40 0,40');
});

test('takes a drawn shape back a vertex at a time', async () => {
  const screen = await render(MapEditorFixture, { tool: 'draw-polygon', drawable: true });
  const surface = screen.getByRole('application');
  const undo = screen.getByRole('button', { name: 'Undo' });

  await press(surface, { x: 20, y: 120 });
  await press(surface, { x: 70, y: 120 });
  await press(surface, { x: 70, y: 170 });
  expect(await read(screen, 'entries')).toBe('add,update,update');

  await undo.click();
  expect((await read(screen, 'outlines')).split('|')[2]).toBe('drawn-1:0,0 50,0');
  await undo.click();
  await undo.click();
  expect(await read(screen, 'kinds')).toBe('near:polygon|far:polygon');
});

test('drops the futures once the document has diverged from them', async () => {
  const screen = await render(MapEditorFixture);
  const surface = screen.getByRole('application');

  await drag(surface, INSIDE_NEAR, { x: 60, y: 50 });
  await screen.getByRole('button', { name: 'Undo' }).click();
  expect(await read(screen, 'history')).toBe('0/1');

  await drag(surface, INSIDE_NEAR, { x: 50, y: 40 });
  expect(await read(screen, 'history')).toBe('1/0');
});

// ── Keys ────────────────────────────────────────────────────────────────────
//
// Chromium's own key input, through `userEvent.keyboard`, on a surface given
// focus the way Tab gives it. `{Key>n}` presses and holds, so the repeats are
// real auto-repeat keydowns and the release is a separate `{/Key}`.

/** Give the surface keyboard focus, as Tab would. */
const focus = async (screen: Awaited<ReturnType<typeof render>>): Promise<void> => {
  instanceOf(screen.getByRole('application').element(), SVGSVGElement).focus();
  await expect.element(screen.getByRole('application')).toHaveFocus();
};

/** What assistive tech hears for the surface's active descendant. */
const focusedName = async (screen: Awaited<ReturnType<typeof render>>): Promise<string> => {
  const id = screen.getByRole('application').element().getAttribute('aria-activedescendant');
  return document.getElementById(id ?? '')?.getAttribute('aria-label') ?? '';
};

/** The polite live region's text: what the last keyboard edit did. */
const announced = async (screen: Awaited<ReturnType<typeof render>>): Promise<string> =>
  screen.getByRole('status').element().textContent ?? '';

test('is described by its keys', async () => {
  const screen = await render(MapEditorFixture);

  await expect
    .element(screen.getByRole('application'))
    .toHaveAccessibleDescription(/Right and left bracket choose the next or previous shape/);
});

test('walks the shapes in paint order with the bracket keys, and names the one it lands on', async () => {
  const screen = await render(MapEditorFixture);
  await focus(screen);

  await userEvent.keyboard(']');
  expect(await read(screen, 'selected')).toBe('near');
  expect(await focusedName(screen)).toBe('area');
  await userEvent.keyboard(']');
  expect(await read(screen, 'selected')).toBe('far');
  await userEvent.keyboard(']');
  expect(await read(screen, 'selected')).toBe('near');
  // `[` opens a key descriptor in `userEvent.keyboard`; `[[` is the key itself.
  await userEvent.keyboard('[[');
  expect(await read(screen, 'selected')).toBe('far');
});

test('moves the selected shape a grid step per arrow, five with Shift', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  await focus(screen);

  await userEvent.keyboard('{ArrowRight}');
  expect(await read(screen, 'positions')).toBe('near@30,20|far@220,20');
  await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
  expect(await read(screen, 'positions')).toBe('near@30,70|far@220,20');
  expect(await announced(screen)).toBe('30, 70');
});

test('records a held arrow as one edit, committed on the key’s release', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  await focus(screen);

  await userEvent.keyboard('{ArrowRight>4}');
  expect(await read(screen, 'positions')).toBe('near@60,20|far@220,20');
  expect(await read(screen, 'history')).toBe('0/0');
  await userEvent.keyboard('{/ArrowRight}');
  expect(await read(screen, 'history')).toBe('1/0');

  await screen.getByRole('button', { name: 'Undo' }).click();
  expect(await read(screen, 'positions')).toBe('near@20,20|far@220,20');
});

test('commits a held arrow when the surface loses focus before the release', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  await focus(screen);

  await userEvent.keyboard('{ArrowLeft>}');
  instanceOf(screen.getByRole('application').element(), SVGSVGElement).blur();

  await expect.poll(() => read(screen, 'history')).toBe('1/0');
  await userEvent.keyboard('{/ArrowLeft}');
});

test('commits the same transform for a key move as for the pointer drag it matches', async () => {
  const pointer = await render(MapEditorFixture, { snap: true });
  await drag(pointer.getByRole('application'), INSIDE_NEAR, { x: 50, y: 30 });
  const dragged = await read(pointer, 'committed');
  expect(dragged).not.toBe('{}');
  await pointer.unmount();

  const screen = await render(MapEditorFixture, { selection: ['near'], snap: true });
  await focus(screen);
  await userEvent.keyboard('{ArrowRight>2/}');

  expect(await read(screen, 'committed')).toBe(dragged);
});

test('refuses to move a locked shape, and says so', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'], locked: true });
  await focus(screen);

  await userEvent.keyboard('{ArrowRight}');

  expect(await read(screen, 'positions')).toBe('near@20,20|far@220,20');
  expect(await announced(screen)).toBe('Locked; it cannot be changed');
  expect(await focusedName(screen)).toBe('area, locked');
});

test('clears the selection on Escape, and lets a second Escape through to the page', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  await focus(screen);
  const passed: boolean[] = [];
  const listen = (event: KeyboardEvent): void => {
    passed.push(!event.defaultPrevented);
  };
  document.addEventListener('keydown', listen);

  await userEvent.keyboard('{Escape}');
  expect(await read(screen, 'selected')).toBe('');
  await userEvent.keyboard('{Escape}');
  document.removeEventListener('keydown', listen);

  expect(passed).toEqual([false, true]);
});

test('leaves chords to the page, so its own Ctrl+Z still works', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  await focus(screen);

  await userEvent.keyboard('{Control>}{ArrowRight}{/Control}');

  expect(await read(screen, 'positions')).toBe('near@20,20|far@220,20');
});

test('enters a shape’s handles on Enter and walks vertices and midpoints in outline order', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  await focus(screen);

  await userEvent.keyboard('{Enter}');
  expect(await focusedName(screen)).toBe('Vertex 1 of 4, at 20, 20');
  await userEvent.keyboard(']');
  expect(await focusedName(screen)).toBe(
    'Midpoint between vertices 1 and 2; Enter adds a vertex here',
  );
  await userEvent.keyboard(']');
  expect(await focusedName(screen)).toBe('Vertex 2 of 4, at 60, 20');
  // Backwards from the first handle wraps to the polygon's closing edge.
  await userEvent.keyboard('[[[[[[');
  expect(await focusedName(screen)).toBe(
    'Midpoint between vertices 4 and 1; Enter adds a vertex here',
  );
});

test('rings the focused vertex only while the surface has focus', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  const surface = instanceOf(screen.getByRole('application').element(), SVGSVGElement);
  const rings = (): number => surface.querySelectorAll('circle[aria-hidden="true"]').length;
  await focus(screen);

  await userEvent.keyboard('{Enter}');
  expect(rings()).toBe(1);
  surface.blur();
  await expect.poll(rings).toBe(0);
});

test('moves the focused vertex, not the shape, as one edit', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  await focus(screen);

  await userEvent.keyboard('{Enter}]]{ArrowRight>2/}');

  expect(await near(screen)).toBe('near:0,0 60,0 40,40 0,40');
  expect(await read(screen, 'positions')).toBe('near@20,20|far@220,20');
  expect(await read(screen, 'history')).toBe('1/0');
});

test('commits the same transform for a key-moved vertex as for a dragged one', async () => {
  const pointer = await render(MapEditorFixture, { selection: ['near'], snap: true });
  await drag(pointer.getByRole('application'), NEAR_CORNER, { x: 60, y: 30 });
  const dragged = await read(pointer, 'committed');
  expect(dragged).not.toBe('{}');
  await pointer.unmount();

  const screen = await render(MapEditorFixture, { selection: ['near'], snap: true });
  await focus(screen);
  await userEvent.keyboard('{Enter}]]{ArrowDown}');

  expect(await read(screen, 'committed')).toBe(dragged);
});

test('adds a vertex at the focused midpoint on Enter, and focuses it', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  await focus(screen);

  await userEvent.keyboard('{Enter}] ');

  expect(await near(screen)).toBe('near:0,0 20,0 40,0 40,40 0,40');
  expect(await focusedName(screen)).toBe('Vertex 2 of 5, at 40, 20');
  expect(await announced(screen)).toBe('Vertex 2 of 5 added');
  expect(await read(screen, 'history')).toBe('1/0');
});

test('adds a vertex at the midpoint and carries it off on an arrow, as ONE step', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  await focus(screen);

  await userEvent.keyboard('{Enter}]{ArrowUp}');
  expect(await near(screen)).toBe('near:0,0 20,-10 40,0 40,40 0,40');
  expect(await read(screen, 'history')).toBe('1/0');

  await screen.getByRole('button', { name: 'Undo' }).click();
  expect(await near(screen)).toBe('near:0,0 40,0 40,40 0,40');
});

test('removes the focused vertex on Delete, and refuses below three', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  await focus(screen);

  await userEvent.keyboard('{Enter}{Delete}');
  expect(await near(screen)).toBe('near:40,0 40,40 0,40');
  expect(await announced(screen)).toBe('Vertex removed; 3 left');
  await userEvent.keyboard('{Backspace}');
  expect(await near(screen)).toBe('near:40,0 40,40 0,40');
  expect(await announced(screen)).toBe('Not removed: this outline needs at least 3 vertices');
  expect(await read(screen, 'history')).toBe('1/0');
});

test('steps back out of the handles on Escape before touching the selection', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  await focus(screen);

  await userEvent.keyboard('{Enter}{Escape}');
  expect(await read(screen, 'selected')).toBe('near');
  expect(await focusedName(screen)).toBe('area');
  // Back at the shape level, the arrows move the whole shape again.
  await userEvent.keyboard('{ArrowRight}');
  expect(await read(screen, 'positions')).toBe('near@30,20|far@220,20');
});

test('offers no handles on a locked shape', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'], locked: true });
  await focus(screen);

  await userEvent.keyboard('{Enter}');

  expect(await focusedName(screen)).toBe('area, locked');
});

test('records nothing for an alt-click that the vertex floor refused', async () => {
  const screen = await render(MapEditorFixture, { selection: ['near'] });
  await focus(screen);
  await userEvent.keyboard('{Enter}{Delete}');

  // `near` is a triangle now, (60,20) (60,60) (20,60): at its floor.
  await altPress(screen.getByRole('application'), { x: 58, y: 58 });

  expect(await near(screen)).toBe('near:40,0 40,40 0,40');
  expect(await read(screen, 'history')).toBe('1/0');
});

test('shows a drawing cursor at the middle of the view when the surface takes focus', async () => {
  const screen = await render(MapEditorFixture, { tool: 'draw-polygon', drawable: true });
  await focus(screen);

  expect(await focusedName(screen)).toBe('Drawing cursor at 150, 110');
});

test('draws an outline with the arrows and Enter, one undo step per vertex, and finishes on Escape', async () => {
  const screen = await render(MapEditorFixture, { tool: 'draw-polygon', drawable: true });
  await focus(screen);

  await userEvent.keyboard('{Enter}{Shift>}{ArrowRight}{/Shift}{Enter}');
  await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift} ');
  expect((await read(screen, 'outlines')).split('|')[2]).toBe('drawn-1:0,0 50,0 50,50');
  expect(await read(screen, 'entries')).toBe('add,update,update');

  await userEvent.keyboard('{Escape}');
  expect(await read(screen, 'kinds')).toBe('near:polygon|far:polygon|drawn-1:polygon');
  expect(await announced(screen)).toBe('Outline finished');
  // Finished: the next Enter starts a new outline rather than extending this one.
  await userEvent.keyboard('{Enter}');
  expect(await read(screen, 'kinds')).toBe(
    'near:polygon|far:polygon|drawn-1:polygon|drawn-2:polygon',
  );
});

test('finishes when Enter is pressed back on the first vertex', async () => {
  const screen = await render(MapEditorFixture, { tool: 'draw-line', drawable: true });
  await focus(screen);

  await userEvent.keyboard('{Enter}{Shift>}{ArrowRight}{/Shift}{Enter}');
  await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}{Enter}');

  expect((await read(screen, 'outlines')).split('|')[2]).toBe('drawn-1:0,0 50,0');
  expect(await announced(screen)).toBe('Outline finished');
});

test('abandons an under-length outline the moment Escape is pressed', async () => {
  const screen = await render(MapEditorFixture, { tool: 'draw-polygon', drawable: true });
  await focus(screen);

  await userEvent.keyboard('{Enter}{ArrowRight}{Enter}{Escape}');

  expect(await read(screen, 'kinds')).toBe('near:polygon|far:polygon');
  expect(await read(screen, 'selected')).toBe('');
  expect(await announced(screen)).toBe('Outline too short to keep; discarded');
});

test('abandons an under-length outline as soon as the tool is switched, not on the next press', async () => {
  const screen = await render(MapEditorFixture, { tool: 'draw-polygon', drawable: true });
  const surface = screen.getByRole('application');
  await press(surface, { x: 20, y: 120 });
  await press(surface, { x: 70, y: 120 });

  await screen.rerender({ tool: 'select' });

  expect(await read(screen, 'kinds')).toBe('near:polygon|far:polygon');
});

test('says drawing is off when the page offers no defaults for a new shape', async () => {
  const screen = await render(MapEditorFixture, { tool: 'draw-polygon' });
  await focus(screen);

  await userEvent.keyboard('{Enter}');

  expect(await read(screen, 'kinds')).toBe('near:polygon|far:polygon');
  expect(await announced(screen)).toBe('Drawing is not available here');
});
