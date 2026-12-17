/**
 * Every published entry imports under Node, and every component it exports
 * renders on the server with the props in `fixtures.ts`.
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, test } from 'vite-plus/test';
import pkg from '../../package.json' with { type: 'json' };
import { fixtures } from './fixtures.ts';
import WithContext from './WithContext.svelte';

const lib = fileURLToPath(new URL('../../src/lib/', import.meta.url));

/** The source module a `./dist/…` export comes from. */
const source = (dist: string): string => {
  const base = join(lib, dist.replace(/^\.\/dist\//, '').replace(/\.js$/, ''));
  const file = [`${base}.ts`, base].find((candidate) => existsSync(candidate));
  if (file === undefined) throw new Error(`no source for ${dist}`);
  return file;
};

/** Names of the `.svelte` defaults a module re-exports, following `export *`. */
const componentNames = (file: string, seen = new Set<string>()): string[] => {
  if (seen.has(file)) return [];
  seen.add(file);
  const text = readFileSync(file, 'utf8');
  const own = [...text.matchAll(/export \{ default as (\w+)[^}]*\} from '[^']+\.svelte'/g)].map(
    (match) => match[1]!,
  );
  const nested = [...text.matchAll(/export \* from '(\.[^']+)'/g)].flatMap((match) =>
    componentNames(join(dirname(file), match[1]!), seen),
  );
  return [...own, ...nested];
};

const entries = Object.entries(pkg.exports).flatMap(([key, value]) =>
  typeof value === 'object' && 'default' in value && value.default.endsWith('.js')
    ? [{ key, file: source(value.default) }]
    : [],
);

const swept = new Set<string>();

const isComponent = (value: unknown): value is Component => typeof value === 'function';

describe.each(entries)('$key', ({ file }) => {
  test('imports and renders every component on the server', async () => {
    const mod: Record<string, unknown> = await import(/* @vite-ignore */ file);
    const failures: string[] = [];
    for (const name of componentNames(file)) {
      swept.add(name);
      const component = mod[name];
      if (!isComponent(component)) {
        failures.push(`${name}: not exported`);
        continue;
      }
      const fixture = fixtures[name];
      if (fixture === undefined) {
        failures.push(`${name}: no fixture in fixtures.ts`);
        continue;
      }
      if ('skip' in fixture) continue;
      try {
        const { body } =
          'setup' in fixture
            ? render(WithContext, { props: { component, setup: fixture.setup } })
            : render(component, { props: fixture.props });
        if (body.trim() === '') failures.push(`${name}: rendered nothing`);
      } catch (error) {
        failures.push(`${name}: ${String(error).split('\n')[0]}`);
      }
    }
    expect(failures).toEqual([]);
    // Instrumented for coverage, the root entry's import alone takes tens of seconds.
  }, 180_000);
});

test('every fixture names an exported component', () => {
  expect(Object.keys(fixtures).filter((name) => !swept.has(name))).toEqual([]);
});
