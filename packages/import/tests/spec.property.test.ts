import { describe, expect, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';
import { decodeImportSpec, ImportSpec } from '../src/index.ts';

const encode = Schema.encodeSync(Schema.toCodecJson(ImportSpec));
const JsonText = Schema.fromJsonString(Schema.Json);
const toText = Schema.encodeSync(JsonText);
const fromText = Schema.decodeSync(JsonText);

describe('decodeImportSpec', () => {
  it.effect.prop('reads back every spec, after a trip through JSON text', [ImportSpec], ([spec]) =>
    Effect.gen(function* () {
      const text = toText(encode(spec));
      const decoded = yield* decodeImportSpec(fromText(text));
      expect(toText(encode(decoded))).toBe(text);
    }),
  );

  it.effect.prop('refuses a spec with a key it does not know', [ImportSpec], ([spec]) =>
    Effect.gen(function* () {
      // A spec encodes to a non-empty object, so the key goes in after its `{`.
      const extra = fromText(`{"extra":true,${toText(encode(spec)).slice(1)}`);
      const result = yield* Effect.result(decodeImportSpec(extra));
      expect(result._tag).toBe('Failure');
    }),
  );
});
