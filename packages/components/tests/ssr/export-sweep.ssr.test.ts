import { readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRawSnippet, type Component } from 'svelte';
import { render } from 'svelte/server';
import { expect, test } from 'vite-plus/test';
import pkg from '../../package.json';
import { fixtures } from './fixtures.ts';

type Conditions = { readonly default?: string };
type Entry = { readonly name: string; readonly source: string };
type PublicComponent = {
  readonly entry: Entry;
  readonly exportName: string;
  readonly source: string;
};

const exportEntries: Record<string, Conditions | string> = pkg.exports;
const testDirectory = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(testDirectory, '../..');
const loaders = {
  ...import.meta.glob<Record<string, unknown>>('../../src/lib/**/*.ts'),
  ...import.meta.glob<Record<string, unknown>>('../../src/lib/**/*.svelte'),
};

function load(source: string): Promise<Record<string, unknown>> {
  const key = relative(testDirectory, source).split(sep).join('/');
  const loader = loaders[key];
  if (!loader) throw new Error(`No Vite loader for ${key}`);
  return loader();
}

function isComponent(value: unknown): value is Component<Record<string, unknown>> {
  return typeof value === 'function';
}

const entries: Entry[] = Object.entries(exportEntries).flatMap(([name, target]) => {
  if (typeof target === 'string' || !target.default) return [];
  const source = resolve(
    packageRoot,
    'src/lib',
    target.default.replace(/^\.\/dist\//, '').replace(/\.js$/, '.ts'),
  );
  return [{ name, source }];
});

const excludedEntries = Object.entries(exportEntries).flatMap(([name, target]) =>
  typeof target === 'string' || !target.default ? [name] : [],
);

const components: PublicComponent[] = [];
const visited = new Set<string>();

function collectComponents(source: string, entry: Entry): void {
  if (visited.has(source)) return;
  visited.add(source);
  const code = readFileSync(source, 'utf8');
  for (const match of code.matchAll(/export\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    const [, clauses, specifier] = match;
    if (!clauses || !specifier) continue;
    const target = resolve(dirname(source), specifier);
    for (const clause of clauses.split(',')) {
      const exportMatch = clause.trim().match(/^default\s+as\s+(\w+)$/);
      if (exportMatch?.[1] && target.endsWith('.svelte')) {
        components.push({ entry, exportName: exportMatch[1], source: target });
      }
    }
  }
  for (const match of code.matchAll(/export\s*\*\s*from\s*['"]([^'"]+)['"]/g)) {
    const specifier = match[1];
    if (!specifier) continue;
    const target = resolve(dirname(source), specifier);
    if (target.endsWith('.ts')) collectComponents(target, entry);
  }
}

for (const entry of entries) collectComponents(entry.source, entry);

const children = createRawSnippet(() => ({
  render: () => '<span>SSR fixture</span>',
}));

const renderable = components.filter(({ exportName }) => !fixtures[exportName]?.skip);

test('the public export graph is non-empty', () => {
  expect(entries.length).toBeGreaterThan(0);
  expect(components.length).toBeGreaterThan(0);
});

test('only the stylesheet export is excluded from Node imports', () => {
  expect(excludedEntries).toEqual(['./theme.css']);
});

test.each(entries)(
  'public entry $name imports under Node',
  async (entry) => {
    await expect(load(entry.source)).resolves.toBeTypeOf('object');
  },
  120_000,
);

test('the fixture manifest exactly covers the public component exports', () => {
  const exported = [...new Set(components.map(({ exportName }) => exportName))].toSorted();
  expect(Object.keys(fixtures).toSorted()).toEqual(exported);
});

test.each(renderable)('$exportName renders under Node', async (component) => {
  const fixture = fixtures[component.exportName];
  if (!fixture || fixture.skip) throw new Error(`Missing SSR fixture for ${component.exportName}`);
  const componentModule = await load(component.source);
  const publicModule = await load(component.entry.source);
  const exported = componentModule.default;
  expect(publicModule[component.exportName]).toBe(exported);
  if (!isComponent(exported)) {
    throw new Error(`${component.exportName} is not a Svelte component`);
  }
  const props: Record<string, unknown> = { ...fixture.props };
  if (fixture.children !== false && !('children' in props)) props.children = children;
  const result = render(exported, { props });
  const markup = `${result.head}${result.body}`.replace(/<!--[\s\S]*?-->/g, '').trim();
  expect(markup.length > 0 || fixture.allowEmpty !== undefined, component.exportName).toBe(true);
});
