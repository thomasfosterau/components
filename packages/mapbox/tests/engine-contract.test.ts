import { test, vi } from 'vite-plus/test';
import { testMapEngineContract } from '@thomasfosterau/components/testing';
import { createMapboxEngine } from '../src/lib/engine.ts';

vi.mock('mapbox-gl', () => {
  type Listener = (event: { readonly error: unknown }) => void;

  const centerOf = (options: Record<string, unknown>): [number, number] | undefined => {
    const center = options['center'];
    if (
      !Array.isArray(center) ||
      center.length !== 2 ||
      typeof center[0] !== 'number' ||
      typeof center[1] !== 'number'
    ) {
      return undefined;
    }
    return [center[0], center[1]];
  };

  class Map {
    readonly #listeners = new globalThis.Map<string, Set<Listener>>();
    #center = { lng: 0, lat: 0 };
    #zoom = 0;
    #bearing = 0;
    #pitch = 0;

    constructor(options: Record<string, unknown>) {
      const center = centerOf(options);
      if (center !== undefined) {
        const [longitude, latitude] = center;
        this.#center = { lng: longitude, lat: latitude };
      }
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
      const center = centerOf(options);
      if (center !== undefined) {
        const [longitude, latitude] = center;
        this.#center = { lng: longitude, lat: latitude };
      }
      this.#zoom = typeof options['zoom'] === 'number' ? options['zoom'] : this.#zoom;
      this.#bearing = typeof options['bearing'] === 'number' ? options['bearing'] : this.#bearing;
      this.#pitch = typeof options['pitch'] === 'number' ? options['pitch'] : this.#pitch;
      queueMicrotask(() => this.#emit('moveend'));
    }

    zoomBy(delta: number): void {
      this.#zoom += delta;
      queueMicrotask(() => this.#emit('moveend'));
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

  return { Map, NavigationControl: class {} };
});

testMapEngineContract(
  'Mapbox engine',
  () => {
    const engine = createMapboxEngine({ accessToken: 'pk.test' });
    return { engine, snapshot: () => engine.snapshot() };
  },
  test,
);
