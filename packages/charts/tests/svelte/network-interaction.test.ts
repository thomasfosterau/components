// @vitest-environment happy-dom
import { flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { afterEach, describe, expect, test, vi } from 'vite-plus/test';
import { NetworkGraph } from '../../src/svelte/index.ts';
import { instanceOf } from '../dom.ts';

const cleanups: Array<() => void> = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  vi.useRealTimers();
});

function mountGraph(props: Partial<ComponentProps<typeof NetworkGraph>> = {}) {
  const target = document.createElement('div');
  document.body.append(target);
  const component = mount(NetworkGraph, {
    target,
    props: {
      nodes: [
        { id: 'a', label: 'Alpha', kind: 'person', href: '#a' },
        { id: 'b', label: 'Beta', kind: 'person', href: '#b' },
      ],
      edges: [{ source: 'a', target: 'b', kind: 'knows' }],
      title: 'People',
      width: 400,
      height: 400,
      animate: false,
      ...props,
    },
  });
  cleanups.push(() => {
    void unmount(component);
    target.remove();
  });
  flushSync();
  const svg = instanceOf(target.querySelector('svg'), SVGSVGElement);
  vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 400, 400));
  const send = <E extends Event>(event: E, to: Element = svg): E => {
    to.dispatchEvent(event);
    flushSync();
    return event;
  };
  return {
    svg,
    node: instanceOf(svg.querySelector('a'), Element),
    transform: () => svg.querySelector('g')?.getAttribute('transform'),
    hint: () => target.querySelector('[data-network-hint] p')?.textContent.trim(),
    hintShown: () =>
      target.querySelector('[data-network-hint]')?.classList.contains('opacity-100') ?? false,
    send,
    // happy-dom's WheelEvent has no modifier keys, so they are set by hand.
    wheel: (modifiers: { readonly ctrlKey?: boolean; readonly metaKey?: boolean } = {}) =>
      send(
        Object.assign(
          new WheelEvent('wheel', { deltaY: -1, bubbles: true, cancelable: true }),
          modifiers,
        ),
      ),
    touch: (type: string, pointerId: number, clientX: number, clientY: number, to?: Element) =>
      send(
        new PointerEvent(type, {
          pointerType: 'touch',
          pointerId,
          clientX,
          clientY,
          bubbles: true,
          cancelable: true,
        }),
        to,
      ),
  };
}

const still = 'translate(0 0) scale(1)';

describe('the wheel', () => {
  test('scrolls the page and shows a hint that goes away', () => {
    vi.useFakeTimers();
    const graph = mountGraph({ zoomHintLabel: 'Ctrl zooms', zoomHintMacLabel: 'Ctrl zooms' });

    expect(graph.wheel().defaultPrevented).toBe(false);
    expect(graph.transform()).toBe(still);
    expect(graph.hint()).toBe('Ctrl zooms');
    expect(graph.hintShown()).toBe(true);
    vi.runAllTimers();
    flushSync();
    expect(graph.hintShown()).toBe(false);
  });

  test.each([{ ctrlKey: true }, { metaKey: true }])('zooms with %o', (modifier) => {
    const graph = mountGraph();

    expect(graph.wheel(modifier).defaultPrevented).toBe(true);
    expect(graph.transform()).not.toBe(still);
    expect(graph.hintShown()).toBe(false);
  });

  test('zooms without a key when gestures are not cooperative', () => {
    const graph = mountGraph({ cooperativeGestures: false });

    expect(graph.wheel().defaultPrevented).toBe(true);
    expect(graph.transform()).not.toBe(still);
  });
});

test('a dragged node moves and does not follow its link; a pressed one does', () => {
  const graph = mountGraph();
  const mouse = (type: string, clientX: number) =>
    graph.send(
      new PointerEvent(type, { pointerId: 1, clientX, clientY: 100, bubbles: true }),
      graph.node,
    );
  const click = () =>
    graph.send(new MouseEvent('click', { bubbles: true, cancelable: true }), graph.node);
  const drawing = graph.svg.innerHTML;

  mouse('pointerdown', 100);
  mouse('pointerup', 100);
  expect(click().defaultPrevented).toBe(false);

  mouse('pointerdown', 100);
  mouse('pointermove', 160);
  mouse('pointerup', 160);
  expect(graph.svg.innerHTML).not.toBe(drawing);
  expect(click().defaultPrevented).toBe(true);
});

describe('touch', () => {
  test('one finger moves neither the graph nor a node', () => {
    const graph = mountGraph();
    const drawing = graph.svg.innerHTML;

    graph.touch('pointerdown', 1, 100, 100);
    graph.touch('pointermove', 1, 160, 100);
    graph.touch('pointercancel', 1, 160, 100);
    graph.touch('pointerdown', 2, 100, 100, graph.node);
    graph.touch('pointermove', 2, 160, 100, graph.node);

    expect(graph.svg.innerHTML).toBe(drawing);
  });

  test('two fingers pan and zoom about their midpoint', () => {
    const graph = mountGraph();

    graph.touch('pointerdown', 1, 100, 200);
    graph.touch('pointerdown', 2, 200, 200);
    graph.touch('pointermove', 2, 300, 200);

    expect(graph.transform()).toBe('translate(-100 -200) scale(2)');
  });

  test('a finger that left no longer counts towards a pinch', () => {
    const graph = mountGraph();

    graph.touch('pointerdown', 1, 100, 200);
    graph.touch('pointercancel', 1, 100, 200);
    graph.touch('pointerdown', 2, 200, 200);
    graph.touch('pointermove', 2, 300, 200);

    expect(graph.transform()).toBe(still);
  });

  test('one finger pans when gestures are not cooperative, until a second lands', () => {
    const graph = mountGraph({ cooperativeGestures: false });

    graph.touch('pointerdown', 1, 100, 200);
    graph.touch('pointermove', 1, 150, 200);
    expect(graph.transform()).toBe('translate(50 0) scale(1)');

    graph.touch('pointerdown', 2, 250, 200);
    graph.touch('pointermove', 2, 270, 200);
    expect(graph.transform()).toMatch(/scale\(1\.2\)$/);
  });

  test('keeps two fingers from scrolling the page, and hints at one', () => {
    const graph = mountGraph({ panHintLabel: 'Two fingers' });
    const touchMove = (count: number) => {
      const event = new Event('touchmove', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'touches', { value: Array.from({ length: count }) });
      return graph.send(event);
    };

    expect(touchMove(2).defaultPrevented).toBe(true);
    expect(graph.hintShown()).toBe(false);
    expect(touchMove(1).defaultPrevented).toBe(false);
    expect(graph.hint()).toBe('Two fingers');
  });
});

test('a kind without a colour draws in the text colour', () => {
  const graph = mountGraph();

  expect(graph.svg.querySelector('line')?.getAttribute('stroke')).toBe('var(--color-base-content)');
});
