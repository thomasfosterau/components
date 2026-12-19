import {
  MapEngineEventTarget,
  type MapEngine,
  type MapEngineEvent,
  type MapEngineEventFor,
  type MapEngineEventName,
  type MapEngineOptions,
  type MapEngineState,
  type MapLayer,
  type MapSource,
} from '../maps/engine.ts';
import type { MapCamera } from '../maps/types.ts';

export type TestMapEngineCall =
  | { readonly type: 'create'; readonly element: HTMLElement; readonly options: MapEngineOptions }
  | { readonly type: 'destroy' }
  | { readonly type: 'setView'; readonly camera: MapCamera }
  | { readonly type: 'panBy'; readonly x: number; readonly y: number }
  | { readonly type: 'zoomBy'; readonly delta: number }
  | { readonly type: 'addSource'; readonly source: MapSource }
  | { readonly type: 'removeSource'; readonly id: string }
  | { readonly type: 'addLayer'; readonly layer: MapLayer }
  | { readonly type: 'removeLayer'; readonly id: string };

export class TestMapEngine implements MapEngine {
  readonly calls: TestMapEngineCall[] = [];
  readonly #events = new MapEngineEventTarget();
  readonly #sources = new Map<string, MapSource>();
  readonly #layers = new Map<string, MapLayer>();
  #created = false;
  #destroyed = false;
  #camera: MapCamera | undefined;
  #element: HTMLElement | undefined;
  #options: MapEngineOptions | undefined;

  get element(): HTMLElement | undefined {
    return this.#element;
  }

  get options(): MapEngineOptions | undefined {
    return this.#options;
  }

  on<E extends MapEngineEventName>(
    event: E,
    listener: (event: MapEngineEventFor<E>) => void,
  ): () => void {
    return this.#events.on(event, listener);
  }

  emit(event: MapEngineEvent): void {
    this.#events.emit(event);
  }

  create(element: HTMLElement, options: MapEngineOptions): void {
    if (this.#created || this.#destroyed) throw new Error('Map engine cannot be created twice');
    this.#element = element;
    this.#options = options;
    this.#camera = options.camera;
    this.#created = true;
    for (const source of options.sources) this.#sources.set(source.id, source);
    for (const layer of options.layers) this.#layers.set(layer.id, layer);
    this.calls.push({ type: 'create', element, options });
    queueMicrotask(() => {
      if (this.#created && !this.#destroyed) this.emit({ type: 'load' });
    });
  }

  destroy(): void {
    if (this.#destroyed) return;
    this.#destroyed = true;
    this.calls.push({ type: 'destroy' });
  }

  setView(camera: MapCamera): void {
    this.#assertReady();
    this.#camera = camera;
    this.calls.push({ type: 'setView', camera });
    queueMicrotask(() => {
      if (this.#created && !this.#destroyed) this.emit({ type: 'camera', camera });
    });
  }

  panBy(x: number, y: number): void {
    this.#assertReady();
    this.calls.push({ type: 'panBy', x, y });
  }

  zoomBy(delta: number): void {
    this.#assertReady();
    this.calls.push({ type: 'zoomBy', delta });
    const camera = this.#camera;
    if (camera === undefined) return;
    this.#camera = { ...camera, zoom: camera.zoom + delta };
    queueMicrotask(() => {
      if (this.#created && !this.#destroyed && this.#camera !== undefined) {
        this.emit({ type: 'camera', camera: this.#camera });
      }
    });
  }

  addSource(source: MapSource): void {
    this.#assertReady();
    this.#sources.set(source.id, source);
    this.calls.push({ type: 'addSource', source });
  }

  removeSource(id: string): void {
    this.#assertReady();
    this.#sources.delete(id);
    this.calls.push({ type: 'removeSource', id });
  }

  addLayer(layer: MapLayer): void {
    this.#assertReady();
    this.#layers.set(layer.id, layer);
    this.calls.push({ type: 'addLayer', layer });
  }

  removeLayer(id: string): void {
    this.#assertReady();
    this.#layers.delete(id);
    this.calls.push({ type: 'removeLayer', id });
  }

  snapshot(): MapEngineState {
    return {
      created: this.#created && !this.#destroyed,
      destroyed: this.#destroyed,
      sourceIds: [...this.#sources.keys()],
      layerIds: [...this.#layers.keys()],
    };
  }

  #assertReady(): void {
    if (!this.#created || this.#destroyed) throw new Error('Map engine is not ready');
  }
}

export const createTestMapEngine = (): TestMapEngine => new TestMapEngine();

export interface MapEngineContractHarness {
  readonly engine: MapEngine;
  snapshot(): MapEngineState;
}

export type MapEngineContractTest = (name: string, run: () => void | Promise<void>) => unknown;

const assert = (condition: boolean, message: string): void => {
  if (!condition) throw new Error(message);
};

const same = (left: unknown, right: unknown): boolean =>
  JSON.stringify(left) === JSON.stringify(right);

export const testMapEngineContract = (
  name: string,
  createHarness: () => MapEngineContractHarness,
  test: MapEngineContractTest,
): void => {
  test(`${name}: implements the map engine contract`, async () => {
    const harness = createHarness();
    const { engine } = harness;
    const element = document.createElement('div');
    const camera: MapCamera = {
      centre: { longitude: 144.963, latitude: -37.814 },
      zoom: 13,
    };
    const source: MapSource = {
      id: 'site',
      data: { type: 'geojson', data: { type: 'Point', coordinates: [144.963, -37.814] } },
    };
    const layer: MapLayer = { id: 'site-point', source: source.id, type: 'circle' };
    const options: MapEngineOptions = {
      style: { kind: 'url', url: 'https://example.test/style.json' },
      camera,
      sources: [source],
      layers: [layer],
      panHintLabel: 'Use two fingers to move the map',
      zoomHintLabel: 'Use ctrl + scroll to zoom the map',
      zoomHintMacLabel: 'Use ⌘ + scroll to zoom the map',
    };
    const loaded = new Promise<void>((resolve) => {
      const off = engine.on('load', () => {
        off();
        resolve();
      });
    });

    await engine.create(element, options);
    await loaded;

    let state = harness.snapshot();
    assert(state.created && !state.destroyed, `${name}: create did not ready the engine`);
    assert(same(state.sourceIds, [source.id]), `${name}: initial source was not added`);
    assert(same(state.layerIds, [layer.id]), `${name}: initial layer was not added`);

    const nextCamera: MapCamera = {
      centre: { longitude: 145.1, latitude: -37.7 },
      zoom: 14,
      bearing: 30,
      pitch: 45,
    };
    const moved = new Promise<MapCamera>((resolve) => {
      const off = engine.on('camera', (event) => {
        off();
        resolve(event.camera);
      });
    });
    engine.setView(nextCamera);
    assert(same(await moved, nextCamera), `${name}: setView did not report its camera`);

    engine.panBy(40, -20);
    engine.zoomBy(1);
    const extraSource: MapSource = {
      id: 'extra-source',
      data: { type: 'geojson', data: { type: 'Point', coordinates: [0, 0] } },
    };
    const extraLayer: MapLayer = { id: 'extra-layer', source: extraSource.id, type: 'line' };
    engine.addSource(extraSource);
    engine.addLayer(extraLayer);
    engine.removeLayer(extraLayer.id);
    engine.removeSource(extraSource.id);
    engine.removeLayer(layer.id);
    engine.removeSource(source.id);

    state = harness.snapshot();
    assert(same(state.sourceIds, []), `${name}: sources were not removed`);
    assert(same(state.layerIds, []), `${name}: layers were not removed`);

    engine.destroy();
    engine.destroy();
    state = harness.snapshot();
    assert(!state.created && state.destroyed, `${name}: destroy did not tear down the engine`);

    let threw = false;
    try {
      engine.setView(nextCamera);
    } catch {
      threw = true;
    }
    assert(threw, `${name}: a destroyed engine accepted work`);
  });
};
