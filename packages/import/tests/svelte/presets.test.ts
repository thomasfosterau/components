import type { FieldMapping, ImportSpec } from '@thomasfosterau/components-import';
import { sourceTableFromGrid } from '@thomasfosterau/components-import';
import { expect, test } from 'vite-plus/test';
import { mappingOf } from '../../src/svelte/choices.ts';
import { choicesFrom, readerFor } from '../../src/svelte/presets.ts';
import { personTarget, sourceOf } from './fixtures.ts';

const table = sourceTableFromGrid(
  [
    ['Last', 'First', 'Joined', 'Spent', 'Level'],
    ['Lovelace', 'Ada', '10/12/1815', '1.234,50', 'Gold'],
  ],
  { headerRow: 0, skipRows: 0 },
);

const specOf = (fields: Record<string, FieldMapping>): ImportSpec => ({
  version: 1,
  source: { format: 'csv', readerOptions: {}, table: [0], headerRow: 0, skipRows: 0 },
  fields,
  fingerprint: { format: 'csv', headers: [] },
});

/** The choice a saved mapping of the name field gives. */
const restored = (mapping: FieldMapping) =>
  choicesFrom(personTarget, specOf({ name: mapping }), table, [
    { name: 'lookup', label: 'Look up', columnLabels: ['Code'] },
  ])['name'];

test('each mapping comes back as the settings that make it, on moved columns', () => {
  const saved: Record<string, FieldMapping> = {
    skip: { kind: 'skip' },
    column: {
      kind: 'column',
      column: { header: 'First', index: 0 },
      parse: {
        trimWhitespace: true,
        nullValues: ['', 'N/A', '-'],
        decimalChar: ',',
        groupChar: '.',
        percent: true,
        booleans: ['yes', 'no'],
        datePatterns: ['D/M/YYYY'],
      },
    },
    constant: { kind: 'constant', value: 'gold' },
    template: {
      kind: 'template',
      template: '{0} {1}',
      columns: [
        { header: 'First', index: 0 },
        { header: 'Last', index: 1 },
      ],
    },
    split: { kind: 'split', column: { header: 'First', index: 0 }, separator: ' ', index: 1 },
    regex: { kind: 'regex', column: { header: 'First', index: 0 }, pattern: 'a', group: 0 },
    valueMap: {
      kind: 'valueMap',
      column: { header: 'Level', index: 0 },
      map: { Gold: 'gold' },
      otherwise: 'keep',
    },
    custom: { kind: 'custom', name: 'lookup', columns: [{ header: 'First', index: 0 }] },
  };
  for (const [kind, mapping] of Object.entries(saved)) {
    const choice = restored(mapping);
    expect(choice?.transform?.kind, kind).not.toBe('saved');
    const text = JSON.stringify(choice === undefined ? undefined : mappingOf(table, choice));
    // The columns' names are kept, and their positions are this table's.
    const moved = JSON.stringify(mapping)
      .replaceAll('"First","index":0', '"First","index":1')
      .replaceAll('"Last","index":1', '"Last","index":0')
      .replaceAll('"Level","index":0', '"Level","index":4');
    expect(JSON.parse(text ?? 'null'), kind).toEqual(JSON.parse(moved));
  }
  expect(restored(saved['template'] ?? { kind: 'skip' })?.transform).toEqual({
    kind: 'template',
    template: '{First} {Last}',
  });
});

test('a mapping the settings cannot show in full is kept as it is', () => {
  const column = { header: 'Joined', index: 2 };
  const kept: readonly FieldMapping[] = [
    { kind: 'column', column, parse: { trimWhitespace: true, datePatterns: ['D/M/YYYY', 'YYYY'] } },
    { kind: 'constant', value: 5 },
    { kind: 'custom', name: 'not offered', columns: [column] },
  ];
  for (const mapping of kept) {
    expect(restored(mapping)?.transform).toEqual({ kind: 'saved', mapping });
  }
});

test('a field whose column is gone is left for the suggestions', () => {
  expect(restored({ kind: 'column', column: { header: 'Phone', index: 1 } })).toBeUndefined();
});

test('a saved encoding settles only what detection cannot', () => {
  const file = { ...sourceOf('people.csv', 'Name\nAda\n'), encoding: 'windows-1252' };
  const { source } = specOf({});
  expect(readerFor(file, { ...source, encoding: 'ISO-8859-15' }).encoding).toBe('ISO-8859-15');
  expect(readerFor(file, { ...source, encoding: 'UTF-8' }).encoding).toBeUndefined();
});
