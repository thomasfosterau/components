/**
 * What each public entry costs a consumer: every entry of every package is
 * compiled from its built `dist/` as an app would (Svelte compiled, minified,
 * tree-shaken), and checked against `bundle-budgets.json`: a gzip ceiling
 * for what loads up front, and `forbid`, packages the entry must never reach.
 * `--write` records today's sizes plus headroom, keeping each `forbid`.
 */

import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { build, type Rolldown } from 'vite';

interface Consumer {
  /** `<package><subpath>` and, for a single import, `:<name>`. */
  readonly id: string;
  readonly code: string;
  /** The package's peers stay external: an app installs those anyway. */
  readonly peers: ReadonlyArray<string>;
}

interface Measure {
  readonly min: number;
  readonly gzip: number;
  readonly lazyGzip: number;
  readonly reached: ReadonlyArray<string>;
}

interface Budget {
  readonly gzip: number;
  readonly forbid?: ReadonlyArray<string>;
}

const root = new URL('../', import.meta.url);
const budgetsFile = new URL('bundle-budgets.json', root);
const packages = ['components', 'mapbox', 'maplibre', 'code', 'pdf', 'sheet', 'charts', 'import'];

/** Single imports that show unrelated families are tree-shaken. */
const singles: ReadonlyArray<readonly [string, string]> = [
  ['@thomasfosterau/components', 'Button'],
];

const asRecord = (value: unknown): Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null ? Object.fromEntries(Object.entries(value)) : {};

const readJson = async (url: URL): Promise<Readonly<Record<string, unknown>>> =>
  asRecord(JSON.parse(await readFile(url, 'utf8')));

const asBudget = (value: unknown): Budget | undefined => {
  const { gzip, forbid } = asRecord(value);
  if (typeof gzip !== 'number') return undefined;
  return Array.isArray(forbid)
    ? { gzip, forbid: forbid.filter((pkg) => typeof pkg === 'string') }
    : { gzip };
};

const packageConsumers = async (dir: string): Promise<ReadonlyArray<Consumer>> => {
  const manifest = await readJson(new URL(`packages/${dir}/package.json`, root));
  const name = String(manifest.name);
  const peers = Object.keys(asRecord(manifest.peerDependencies));
  const entries = Object.keys(asRecord(manifest.exports))
    .filter((subpath) => !subpath.endsWith('.json') && !subpath.endsWith('.css'))
    .map((subpath) => name + subpath.slice(1))
    .map((specifier) => ({
      id: specifier,
      code: `import * as m from '${specifier}';\nconsole.log(m);\n`,
      peers,
    }));
  const single = singles
    .filter(([specifier]) => specifier === name)
    .map(([specifier, binding]) => ({
      id: `${specifier}:${binding}`,
      code: `import { ${binding} } from '${specifier}';\nconsole.log(${binding});\n`,
      peers,
    }));
  return [...entries, ...single];
};

/** The npm package a resolved module id or an external specifier belongs to. */
const packageOf = (id: string): string | undefined => {
  const at = id.lastIndexOf('node_modules/');
  if (at === -1 && /^[./\0]/u.test(id)) return undefined;
  const path = at === -1 ? id : id.slice(at + 'node_modules/'.length);
  const [scope = '', name = ''] = path.split('/');
  return scope.startsWith('@') ? `${scope}/${name}` : scope;
};

const gzipBytes = (chunks: ReadonlyArray<Rolldown.OutputChunk>): number =>
  chunks.reduce((sum, chunk) => sum + gzipSync(chunk.code).length, 0);

const measure = async (consumer: Consumer): Promise<Measure> => {
  const entry = '\0consumer.js';
  const result = await build({
    root: new URL('.', root).pathname,
    configFile: false,
    logLevel: 'silent',
    plugins: [
      svelte({ configFile: false, emitCss: false }),
      {
        name: 'consumer',
        resolveId: (id) => (id === entry ? id : undefined),
        load: (id) => (id === entry ? consumer.code : undefined),
      },
    ],
    build: {
      write: false,
      minify: true,
      sourcemap: false,
      reportCompressedSize: false,
      rolldownOptions: {
        input: entry,
        external: (id) => consumer.peers.some((peer) => id === peer || id.startsWith(`${peer}/`)),
      },
    },
  });
  const outputs = Array.isArray(result) ? result : [result];
  const chunks = outputs
    .flatMap((output) => ('output' in output ? output.output : []))
    .filter((file): file is Rolldown.OutputChunk => file.type === 'chunk');
  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  // The entry chunk and what it imports statically load up front; dynamic
  // imports' chunks load later.
  const eager = new Set<string>();
  const visit = (fileName: string): void => {
    const chunk = byName.get(fileName);
    if (chunk === undefined || eager.has(fileName)) return;
    eager.add(fileName);
    chunk.imports.forEach(visit);
  };
  chunks.filter((chunk) => chunk.isEntry).forEach((chunk) => visit(chunk.fileName));
  const eagerChunks = chunks.filter((chunk) => eager.has(chunk.fileName));
  const reached = new Set(
    chunks
      .flatMap((chunk) => [...chunk.moduleIds, ...chunk.imports])
      .filter((id) => !byName.has(id))
      .map(packageOf)
      .filter((pkg): pkg is string => pkg !== undefined),
  );
  return {
    min: eagerChunks.reduce((sum, chunk) => sum + Buffer.byteLength(chunk.code), 0),
    gzip: gzipBytes(eagerChunks),
    lazyGzip: gzipBytes(chunks.filter((chunk) => !eager.has(chunk.fileName))),
    reached: [...reached].toSorted(),
  };
};

type Result = readonly [Consumer, Measure];

/** One build at a time: several at once exhaust a CI runner's memory. */
const measureAll = (consumers: ReadonlyArray<Consumer>): Promise<ReadonlyArray<Result>> =>
  consumers.reduce<Promise<ReadonlyArray<Result>>>(
    (done, consumer) =>
      done.then(async (results) => [...results, [consumer, await measure(consumer)] as const]),
    Promise.resolve([]),
  );

const kb = (bytes: number): string => `${(bytes / 1024).toFixed(1)} kB`;

/** Today's size plus 10%, rounded up to the next 500 bytes. */
const withHeadroom = (gzip: number): number => Math.ceil((gzip * 1.1) / 500) * 500;

const write = process.argv.includes('--write');
const stored = await readJson(budgetsFile);
const results = await measureAll((await Promise.all(packages.map(packageConsumers))).flat());

const failures: Array<string> = [];
const next: Record<string, Budget> = {};
const rows = results.map(([consumer, result]) => {
  const budget = asBudget(stored[consumer.id]);
  const forbid = budget?.forbid;
  next[consumer.id] = forbid
    ? { gzip: withHeadroom(result.gzip), forbid }
    : { gzip: withHeadroom(result.gzip) };
  const breaches = (forbid ?? []).filter((pkg) => result.reached.includes(pkg));
  if (breaches.length > 0) failures.push(`${consumer.id} reaches ${breaches.join(', ')}`);
  if (!write && budget === undefined) failures.push(`${consumer.id} has no budget`);
  if (budget !== undefined && result.gzip > budget.gzip) {
    failures.push(`${consumer.id}: ${kb(result.gzip)} gzip is over its ${kb(budget.gzip)} budget`);
  }
  return [
    consumer.id.padEnd(44),
    kb(result.min).padStart(11),
    kb(result.gzip).padStart(10),
    (budget ? kb(budget.gzip) : '-').padStart(10),
    kb(result.lazyGzip).padStart(10),
    `  ${result.reached.join(' ')}`,
  ].join('');
});

console.log(
  `${'entry'.padEnd(44)}${'min'.padStart(11)}${'gzip'.padStart(10)}${'budget'.padStart(10)}${'lazy gzip'.padStart(10)}  third-party`,
);
console.log(rows.join('\n'));

if (write) {
  await writeFile(budgetsFile, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`\nWrote ${Object.keys(next).length} budgets to bundle-budgets.json.`);
} else if (failures.length > 0) {
  console.error(
    `\n${failures.join('\n')}\n\nIf the growth is intended, run \`vp run bundle:budgets -- --write\` and commit bundle-budgets.json.`,
  );
  process.exitCode = 1;
}
