import type {
  MapEngine,
  MapEngineEventFor,
  MapEngineEventName,
  MapEngineOptions,
  MapEngineState,
  MapLayer,
  MapSource,
  MapCamera,
} from '@thomasfosterau/components/maps';
import { MapEngineEventTarget } from '@thomasfosterau/components/maps';
import type {
  AddLayerObject,
  CanvasSourceSpecification,
  Map as MaplibreMap,
  SourceSpecification,
} from 'maplibre-gl';

export interface MaplibreEngineOptions {
  /**
   * Where your bundler serves MapLibre's worker. With Vite:
   * `import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'`.
   * MapLibre keeps one worker URL per page, so the last engine created sets it.
   */
  readonly workerUrl: string;
}

export interface MaplibreEngine extends MapEngine {
  snapshot(): MapEngineState;
}

type MaplibreSource = SourceSpecification | CanvasSourceSpecification;

const SOURCE_TYPES: ReadonlySet<string> = new Set([
  'vector',
  'raster',
  'raster-dem',
  'geojson',
  'video',
  'image',
  'canvas',
]);
const LAYER_TYPES: ReadonlySet<string> = new Set([
  'fill',
  'line',
  'symbol',
  'circle',
  'heatmap',
  'fill-extrusion',
  'raster',
  'hillshade',
  'color-relief',
  'background',
]);

const isMaplibreSource = (data: unknown): data is MaplibreSource => {
  if (typeof data !== 'object' || data === null || !('type' in data)) return false;
  return typeof data.type === 'string' && SOURCE_TYPES.has(data.type);
};

const isMaplibreLayer = (layer: unknown): layer is AddLayerObject => {
  if (typeof layer !== 'object' || layer === null || !('type' in layer)) return false;
  return typeof layer.type === 'string' && LAYER_TYPES.has(layer.type);
};

const cameraOf = (map: MaplibreMap): MapCamera => {
  const centre = map.getCenter();
  return {
    centre: { longitude: centre.lng, latitude: centre.lat },
    zoom: map.getZoom(),
    bearing: map.getBearing(),
    pitch: map.getPitch(),
  };
};

export const createMaplibreEngine = (options: MaplibreEngineOptions): MaplibreEngine => {
  const events = new MapEngineEventTarget();
  const sources = new Set<string>();
  const layers = new Set<string>();
  let map: MaplibreMap | undefined;
  let created = false;
  let destroyed = false;

  const ready = (): MaplibreMap => {
    if (!created || destroyed || map === undefined) throw new Error('Map engine is not ready');
    return map;
  };

  const insertSource = (target: MaplibreMap, source: MapSource): void => {
    if (!isMaplibreSource(source.data)) throw new Error('Invalid MapLibre source');
    target.addSource(source.id, source.data);
    sources.add(source.id);
  };

  const insertLayer = (target: MaplibreMap, layer: MapLayer): void => {
    if (!isMaplibreLayer(layer)) throw new Error('Invalid MapLibre layer');
    target.addLayer(layer);
    layers.add(layer.id);
  };

  return {
    on<E extends MapEngineEventName>(
      event: E,
      listener: (event: MapEngineEventFor<E>) => void,
    ): () => void {
      return events.on(event, listener);
    },

    async create(element: HTMLElement, engineOptions: MapEngineOptions): Promise<void> {
      if (created || destroyed) throw new Error('Map engine cannot be created twice');
      let loading: MaplibreMap | undefined;
      try {
        const [, maplibre] = await Promise.all([
          import('maplibre-gl/dist/maplibre-gl.css'),
          import('maplibre-gl'),
        ]);
        if (destroyed) throw new Error('Map engine is not ready');
        maplibre.setWorkerUrl(options.workerUrl);
        loading = new maplibre.Map({
          container: element,
          style: engineOptions.style.url,
          center: [engineOptions.camera.centre.longitude, engineOptions.camera.centre.latitude],
          zoom: engineOptions.camera.zoom,
          bearing: engineOptions.camera.bearing ?? 0,
          pitch: engineOptions.camera.pitch ?? 0,
          cooperativeGestures: true,
          keyboard: false,
          locale: {
            'CooperativeGesturesHandler.WindowsHelpText': engineOptions.zoomHintLabel,
            'CooperativeGesturesHandler.MacHelpText': engineOptions.zoomHintMacLabel,
            'CooperativeGesturesHandler.MobileHelpText': engineOptions.panHintLabel,
          },
        });
        const active = loading;
        map = active;
        created = true;
        active.addControl(new maplibre.NavigationControl({ showCompass: true, showZoom: true }));
        active.on('load', () => {
          if (!created || destroyed) return;
          try {
            for (const source of engineOptions.sources) insertSource(active, source);
            for (const layer of engineOptions.layers) insertLayer(active, layer);
          } catch (error) {
            events.emit({ type: 'error', error });
          }
          events.emit({ type: 'load' });
        });
        active.on('error', (event) => {
          events.emit({ type: 'error', error: event.error });
        });
        active.on('moveend', () => {
          if (map !== undefined && !destroyed) {
            events.emit({ type: 'camera', camera: cameraOf(map) });
          }
        });
      } catch (error) {
        loading?.remove();
        map = undefined;
        created = false;
        throw error;
      }
    },

    destroy(): void {
      if (destroyed) return;
      destroyed = true;
      const active = map;
      map = undefined;
      active?.remove();
    },

    setView(camera: MapCamera): void {
      ready().jumpTo({
        center: [camera.centre.longitude, camera.centre.latitude],
        zoom: camera.zoom,
        bearing: camera.bearing ?? 0,
        pitch: camera.pitch ?? 0,
      });
    },

    panBy(x: number, y: number): void {
      ready().panBy([x, y]);
    },

    zoomBy(delta: number): void {
      const active = ready();
      active.jumpTo({ zoom: active.getZoom() + delta });
    },

    addSource(source: MapSource): void {
      insertSource(ready(), source);
    },

    removeSource(id: string): void {
      ready().removeSource(id);
      sources.delete(id);
    },

    addLayer(layer: MapLayer): void {
      insertLayer(ready(), layer);
    },

    removeLayer(id: string): void {
      ready().removeLayer(id);
      layers.delete(id);
    },

    snapshot(): MapEngineState {
      return {
        created: created && !destroyed,
        destroyed,
        sourceIds: [...sources],
        layerIds: [...layers],
      };
    },
  };
};
