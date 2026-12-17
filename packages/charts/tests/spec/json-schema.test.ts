import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';
import { buildJsonSchema } from '../../src/spec/internal/json-schema.ts';

const here = dirname(fileURLToPath(import.meta.url));
const artifactPath = resolve(here, '../../schema/chart-spec.v1.json');

type JsonSchema = {
  $ref?: string;
  $defs: Record<string, Record<string, unknown>>;
  [key: string]: unknown;
};

const emitted = buildJsonSchema() as JsonSchema;

describe('JSON Schema artifact', () => {
  it('committed artifact is in sync with the schema source (run `vp run --filter ./packages/charts emit-schema` if this fails)', () => {
    const committed = JSON.parse(readFileSync(artifactPath, 'utf8')) as unknown;
    expect(committed).toEqual(emitted);
  });

  it('declares JSON Schema draft 2020-12', () => {
    expect(emitted.$schema).toBe('https://json-schema.org/draft/2020-12/schema');
  });

  it('roots at the ChartDocument union of a single chart and a layered one', () => {
    expect(emitted.$ref).toBe('#/$defs/ChartDocument');
    expect(emitted.$defs['ChartSpec']).toBeDefined();
    expect(emitted.$defs['LayerSpec']?.['required']).toEqual(['specVersion', 'layer']);
    expect(emitted.$defs['LayerSpec']?.['additionalProperties']).toBe(false);
  });

  it('requires specVersion, mark, encoding, and data', () => {
    expect(emitted.$defs['ChartSpec']?.['required']).toEqual([
      'specVersion',
      'mark',
      'encoding',
      'data',
    ]);
  });

  it('rejects unknown top-level properties', () => {
    expect(emitted.$defs['ChartSpec']?.['additionalProperties']).toBe(false);
  });

  describe('discriminated union emission', () => {
    // Swift Codable / kotlinx.serialization codegen needs the data union to be
    // an unambiguous oneOf whose branches are distinguishable by required keys.
    it('data emits as a clean oneOf of $refs', () => {
      expect(emitted.$defs['Data']?.['oneOf']).toEqual([
        { $ref: '#/$defs/InlineData' },
        { $ref: '#/$defs/DataRef' },
      ]);
    });

    it('the InlineData branch requires `values`', () => {
      expect(emitted.$defs['InlineData']?.['required']).toEqual(['values']);
    });

    it('the DataRef branch requires `ref`', () => {
      expect(emitted.$defs['DataRef']?.['required']).toEqual(['ref']);
    });
  });

  describe('cross-language friendliness', () => {
    it('mark and field type are plain string enums', () => {
      expect(emitted.$defs['Mark']).toMatchObject({
        type: 'string',
        enum: ['bar', 'line', 'point', 'area', 'tree', 'rule', 'rect', 'sector'],
      });
      expect(emitted.$defs['FieldType']).toMatchObject({
        type: 'string',
        enum: ['quantitative', 'ordinal', 'nominal', 'temporal'],
      });
    });

    it('datum values are plain JSON primitives (no NaN/Infinity encodings)', () => {
      expect(emitted.$defs['DatumValue']).toMatchObject({
        anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }, { type: 'null' }],
      });
    });

    it('every definition the spec references exists in $defs', () => {
      const json = JSON.stringify(emitted);
      const refs = [...json.matchAll(/"\$ref":"#\/\$defs\/([^"]+)"/g)].map((m) => m[1]);
      for (const ref of refs) {
        expect(emitted.$defs[ref ?? ''], `missing $defs entry: ${ref}`).toBeDefined();
      }
    });

    it('contains no geometry, pixel, or renderer concepts (grammar-level invariant)', () => {
      const json = JSON.stringify(emitted).toLowerCase();
      for (const forbidden of ['pixel', 'svg', 'canvas', 'webgl', 'webgpu', '"path"', 'viewbox']) {
        expect(json).not.toContain(forbidden);
      }
    });
  });
});
