import { test, vi } from 'vite-plus/test';
import { testMapEngineContract } from '@thomasfosterau/components/testing';
import { createMaplibreEngine } from '../src/lib/engine.ts';

vi.mock('maplibre-gl', () => {
  type Listener = (event: { readonly error: unknown }) => void;

  class Map {
    readonly #listeners = new globalThis.Map<string, Set<Listener>>();
    #center = { lng: 0, lat: 0 };
    #zoom = 0;
    #bearing = 0;
    #pitch = 0;

    constructor(options: Record<string, unknown>) {
      this.#updateCenter(options);
      this.#zoom = typeof options['zoom'] === 'number' ? options['zoom'] : 0;
      this.#bearing = typeof options['bearing'] === 'number' ? options['bearing'] : 0;
      this.#pitch = typeof options['pitch'] === 'number' ? options['pitch'] : 0;
      queueMicrotask(() => this.#emit('load'));
    }

    addControl() {}
    addSource() {}
    removeSource() {}
    addLayer() {}
    removeLayer() {}
    panBy() {}

    on(event: string, listener: Listener): this {
      const listeners = this.#listeners.get(event) ?? new Set<Listener>();
      listeners.add(listener);
      this.#listeners.set(event, listeners);
      return this;
    }

    remove(): void {
      this.#listeners.clear();
    }

    jumpTo(options: Record<string, unknown>): void {
      this.#updateCenter(options);
      this.#zoom = typeof options['zoom'] === 'number' ? options['zoom'] : this.#zoom;
      this.#bearing = typeof options['bearing'] === 'number' ? options['bearing'] : this.#bearing;
      this.#pitch = typeof options['pitch'] === 'number' ? options['pitch'] : this.#pitch;
      queueMicrotask(() => this.#emit('moveend'));
    }

    zoomBy(delta: number): void {
      this.#zoom += delta;
      queueMicrotask(() => this.#emit('moveend'));
    }

    #updateCenter(options: Record<string, unknown>): void {
      const center = options['center'];
      if (
        !Array.isArray(center) ||
        center.length !== 2 ||
        typeof center[0] !== 'number' ||
        typeof center[1] !== 'number'
      ) {
        return;
      }
      this.#center = { lng: center[0], lat: center[1] };
    }

    getCenter(): { readonly lng: number; readonly lat: number } {
      return this.#center;
    }

    getZoom(): number {
      return this.#zoom;
    }

    getBearing(): number {
      return this.#bearing;
    }

    getPitch(): number {
      return this.#pitch;
    }

    #emit(event: string): void {
      for (const listener of this.#listeners.get(event) ?? []) listener({ error: undefined });
    }
  }

  return { Map, NavigationControl: class {}, setWorkerUrl: () => {} };
});

testMapEngineContract(
  'MapLibre engine',
  () => {
    const engine = createMaplibreEngine({ workerUrl: '/worker.mjs' });
    return { engine, snapshot: () => engine.snapshot() };
  },
  test,
);
