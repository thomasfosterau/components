import type { MapCamera, MapStyle } from './types.ts';

export interface MapSource {
  readonly id: string;
  readonly data: unknown;
}

export interface MapLayer {
  readonly id: string;
  readonly source: string;
  readonly type: string;
  readonly layout?: Readonly<Record<string, unknown>> | undefined;
  readonly paint?: Readonly<Record<string, unknown>> | undefined;
  readonly filter?: unknown;
}

export interface MapEngineOptions {
  readonly style: MapStyle;
  readonly camera: MapCamera;
  readonly sources: readonly MapSource[];
  readonly layers: readonly MapLayer[];
  readonly panHintLabel: string;
  readonly zoomHintLabel: string;
  readonly zoomHintMacLabel: string;
}

export type MapEngineEvent =
  | { readonly type: 'load' }
  | { readonly type: 'error'; readonly error: unknown }
  | { readonly type: 'camera'; readonly camera: MapCamera };

export type MapEngineEventName = MapEngineEvent['type'];
export type MapEngineEventFor<E extends MapEngineEventName> = Extract<
  MapEngineEvent,
  { readonly type: E }
>;

export interface MapEngineEvents {
  on<E extends MapEngineEventName>(
    event: E,
    listener: (event: MapEngineEventFor<E>) => void,
  ): () => void;
}

export interface MapEngine extends MapEngineEvents {
  create(element: HTMLElement, options: MapEngineOptions): void | Promise<void>;
  destroy(): void;
  setView(camera: MapCamera): void;
  /** Move the view `x` CSS pixels right and `y` down. */
  panBy(x: number, y: number): void;
  zoomBy(delta: number): void;
  addSource(source: MapSource): void;
  removeSource(id: string): void;
  addLayer(layer: MapLayer): void;
  removeLayer(id: string): void;
}

const isEventFor = <E extends MapEngineEventName>(
  candidate: MapEngineEvent,
  event: E,
): candidate is MapEngineEventFor<E> => candidate.type === event;

export class MapEngineEventTarget implements MapEngineEvents {
  readonly #listeners = new Set<(event: MapEngineEvent) => void>();

  on<E extends MapEngineEventName>(
    event: E,
    listener: (event: MapEngineEventFor<E>) => void,
  ): () => void {
    const registered = (candidate: MapEngineEvent): void => {
      if (isEventFor(candidate, event)) listener(candidate);
    };
    this.#listeners.add(registered);
    return () => this.#listeners.delete(registered);
  }

  emit(event: MapEngineEvent): void {
    this.#listeners.forEach((listener) => listener(event));
  }
}

export interface MapEngineState {
  readonly created: boolean;
  readonly destroyed: boolean;
  readonly sourceIds: readonly string[];
  readonly layerIds: readonly string[];
}
