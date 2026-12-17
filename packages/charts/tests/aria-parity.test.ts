/**
 * The Svelte and `/richtext` interpreters name the same chart the same way,
 * so a chart that passes an accessibility check in one passes in the other.
 */
import { render } from 'svelte/server';
import { describe, expect, it } from 'vite-plus/test';
import { computeContext } from '../src/core/index.ts';
import { renderContextToSvg } from '../src/richtext/index.ts';
import { parseSpec } from '../src/spec/index.ts';
import { Chart } from '../src/svelte/index.ts';

const specWith = (config: { title?: string }) =>
  parseSpec({
    specVersion: '1',
    mark: 'bar',
    encoding: { x: { field: 'cat', type: 'nominal' }, y: { field: 'v', type: 'quantitative' } },
    data: { values: [{ cat: 'a', v: 1 }] },
    config,
  });

/** The root `<svg>`'s role and accessible name. */
const rootAria = (html: string) => {
  const root = /<svg\b[^>]*>/.exec(html)?.[0] ?? '';
  return {
    role: /\brole="([^"]*)"/.exec(root)?.[1],
    name: /\baria-label="([^"]*)"/.exec(root)?.[1],
  };
};

const cases = [
  { case: 'titled', config: { title: 'Sales' }, expected: { role: 'img', name: 'Sales' } },
  { case: 'untitled', config: {}, expected: { role: 'img', name: 'Chart data' } },
];

describe('accessible name parity', () => {
  it.each(cases)('$case: both interpreters name the image alike', ({ config, expected }) => {
    const spec = specWith(config);
    const svelte = render(Chart, { props: { spec } }).body;
    const richtext = renderContextToSvg(computeContext(spec, { width: 640, height: 360 }), {
      title: spec.config?.title,
    });
    expect(rootAria(svelte)).toEqual(expected);
    expect(rootAria(richtext)).toEqual(expected);
  });
});
