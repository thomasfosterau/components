import { assert, describe, it } from '@effect/vitest';
import * as Array from 'effect/Array';
import * as Arbitrary from 'effect/Arbitrary';
import { ChartDocument as ChartDocumentSchema } from '../../src/spec/internal/spec.ts';
import {
  encodeSpec,
  isLayerSpec,
  parseSpec,
  validateSpec,
  type Channel,
  type ChartDocument,
  type ChartSpec,
  type Encoding,
  type FieldType,
  type Layer,
  type LayerSpec,
} from '../../src/spec/index.ts';

type MutableEncoding = { -readonly [K in keyof Encoding]?: Channel };

const readChannel = (
  encoding: Encoding,
  key: keyof Encoding,
  fallback: string,
  type: FieldType = encoding[key]?.type ?? 'nominal',
): Channel => ({ field: encoding[key]?.field ?? fallback, type });

const copyChannels = (
  source: Encoding,
  target: MutableEncoding,
  keys: ReadonlyArray<keyof Encoding>,
  type?: FieldType,
): void => {
  Array.forEach(keys, (key) => {
    const channel = source[key];
    if (channel !== undefined) {
      target[key] = { field: channel.field, type: type ?? channel.type };
    }
  });
};

const continuous = (channel: Channel): boolean =>
  channel.type === 'quantitative' || channel.type === 'temporal';

const validSingle = (spec: ChartSpec): ChartSpec => {
  const base = {
    specVersion: spec.specVersion,
    mark: spec.mark,
    data: spec.data,
    scales: spec.scales ?? {},
    config: spec.config ?? {},
    extensions: spec.extensions ?? {},
  };
  const encoding: MutableEncoding = {};

  if (spec.mark === 'tree') {
    encoding.id = readChannel(spec.encoding, 'id', 'id');
    encoding.parent = readChannel(spec.encoding, 'parent', 'parent');
    copyChannels(spec.encoding, encoding, ['label', 'color', 'size', 'opacity']);
    return {
      ...base,
      specVersion: spec.specVersion === '1' ? '1.1' : spec.specVersion,
      encoding,
      tree: spec.tree ?? {},
    };
  }

  if (spec.mark === 'sector') {
    encoding.theta = readChannel(spec.encoding, 'theta', 'theta', 'quantitative');
    copyChannels(spec.encoding, encoding, ['color', 'size', 'opacity']);
    return { ...base, specVersion: '1.2', encoding, sector: spec.sector ?? {} };
  }

  if (spec.mark === 'rule') {
    copyChannels(spec.encoding, encoding, ['color', 'size', 'opacity']);
    if (spec.encoding.x2 !== undefined && spec.encoding.y !== undefined) {
      encoding.x = readChannel(spec.encoding, 'x', 'x', 'quantitative');
      encoding.x2 = readChannel(spec.encoding, 'x2', 'x2', 'quantitative');
      encoding.y = readChannel(spec.encoding, 'y', 'y');
    } else if (spec.encoding.y2 !== undefined && spec.encoding.x !== undefined) {
      encoding.y = readChannel(spec.encoding, 'y', 'y', 'quantitative');
      encoding.y2 = readChannel(spec.encoding, 'y2', 'y2', 'quantitative');
      encoding.x = readChannel(spec.encoding, 'x', 'x');
    } else if (spec.encoding.y !== undefined && spec.encoding.x === undefined) {
      encoding.y = readChannel(spec.encoding, 'y', 'y');
    } else {
      encoding.x = readChannel(spec.encoding, 'x', 'x');
    }
    return { ...base, specVersion: '1.2', encoding };
  }

  if (spec.mark === 'rect') {
    encoding.x = readChannel(spec.encoding, 'x', 'x');
    encoding.y = readChannel(spec.encoding, 'y', 'y');
    if (continuous(encoding.x)) {
      encoding.x2 = readChannel(spec.encoding, 'x2', 'x2', encoding.x.type);
    }
    if (continuous(encoding.y)) {
      encoding.y2 = readChannel(spec.encoding, 'y2', 'y2', encoding.y.type);
    }
    copyChannels(spec.encoding, encoding, ['color', 'size', 'opacity']);
    return { ...base, specVersion: '1.2', encoding };
  }

  copyChannels(spec.encoding, encoding, ['x', 'y', 'color', 'size', 'opacity']);
  if (spec.mark === 'bar' && spec.specVersion !== '1') {
    Array.forEach(
      [
        ['x2', 'x'],
        ['y2', 'y'],
      ] as const,
      ([end, start]) => {
        const startChannel = encoding[start];
        if (
          startChannel !== undefined &&
          continuous(startChannel) &&
          spec.encoding[end] !== undefined
        ) {
          encoding[end] = readChannel(spec.encoding, end, end, startChannel.type);
        }
      },
    );
  }
  if (
    (spec.mark === 'bar' || spec.mark === 'area') &&
    spec.specVersion === '1.2' &&
    encoding.x2 === undefined &&
    encoding.y2 === undefined &&
    encoding.x !== undefined &&
    encoding.y !== undefined
  ) {
    if (encoding.y.type === 'quantitative' && encoding.x.type !== 'quantitative') {
      const stack = spec.encoding.y?.stack;
      if (stack !== undefined) encoding.y = { ...encoding.y, stack };
    } else if (encoding.x.type === 'quantitative' && encoding.y.type !== 'quantitative') {
      const stack = spec.encoding.x?.stack;
      if (stack !== undefined) encoding.x = { ...encoding.x, stack };
    }
  }
  return { ...base, encoding };
};

const validLayer = (layer: Layer, sharedData: LayerSpec['data']): Layer => {
  const encoding: MutableEncoding = {};
  copyChannels(layer.encoding, encoding, ['color', 'size', 'opacity']);
  if (encoding.color !== undefined) encoding.color = { ...encoding.color, type: 'nominal' };
  const data = layer.data ?? sharedData ?? { values: [] };

  if (layer.mark === 'rule') {
    if (layer.encoding.y !== undefined && layer.encoding.x === undefined) {
      encoding.y = readChannel(layer.encoding, 'y', 'y', 'nominal');
    } else {
      encoding.x = readChannel(layer.encoding, 'x', 'x', 'nominal');
    }
  } else if (layer.mark === 'rect') {
    encoding.x = readChannel(layer.encoding, 'x', 'x', 'nominal');
    encoding.y = readChannel(layer.encoding, 'y', 'y', 'nominal');
  } else {
    copyChannels(layer.encoding, encoding, ['x', 'y'], 'nominal');
  }
  return { mark: layer.mark, encoding, data };
};

const validLayered = (spec: LayerSpec): LayerSpec => {
  const data = spec.data ?? { values: [] };
  const [first, ...rest] = spec.layer;
  return {
    specVersion: '1.2',
    layer: [validLayer(first, data), ...rest.map((layer) => validLayer(layer, data))],
    data,
    scales: spec.scales ?? {},
    config: spec.config ?? {},
    extensions: spec.extensions ?? {},
  };
};

const toValidDocument = (document: ChartDocument): ChartDocument =>
  isLayerSpec(document) ? validLayered(document) : validSingle(document);

const validDocument = Arbitrary.schema(ChartDocumentSchema).pipe(
  Arbitrary.map((document) => parseSpec(toValidDocument(document))),
);

const propertyOptions = { arbitrary: { runs: 50, seed: 834, size: 6 } };

describe('chart spec codec properties', () => {
  it.prop(
    'parse(encode(spec)) is identity on valid specs',
    [validDocument],
    ([spec]) => {
      assert.deepStrictEqual(parseSpec(encodeSpec(spec)), spec);
    },
    propertyOptions,
  );

  it.prop(
    'encoded specs survive a JSON round-trip and validate',
    [validDocument],
    ([spec]) => {
      const encoded = encodeSpec(spec);
      const json: unknown = JSON.parse(JSON.stringify(encoded));
      assert.deepStrictEqual(json, encoded);
      const result = validateSpec(json);
      assert.ok(result.ok);
      if (result.ok) assert.deepStrictEqual(result.value, spec);
    },
    propertyOptions,
  );
});
