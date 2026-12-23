/**
 * The MapLibre engine for `@thomasfosterau/components/maps`, with `DynamicMap`
 * and `Map` wired to it. The engine's `create` is the only runtime load of
 * `maplibre-gl` and its stylesheet. The plan editor, shape geometry and
 * GeoJSON seam are re-exported from the core `/maps` entry.
 *
 * @module
 */

export { default as DynamicMap } from './DynamicMap.svelte';
export { default as Map } from './Map.svelte';
export { MapEditor, MapShapeView } from '@thomasfosterau/components/maps';
export { createMaplibreEngine, type MaplibreEngine, type MaplibreEngineOptions } from './engine.ts';
export {
  blankShape,
  dragShape,
  dragVertex,
  edgeMidpoints,
  HANDLE_TOLERANCE,
  insertVertex,
  isDrawable,
  midpointAt,
  removeVertex,
  shapeAt,
  shapeBounds,
  shapePath,
  shapeVertices,
  vertexAt,
  type MapEdit,
  type MapShape,
} from '@thomasfosterau/components/maps';
export {
  canvasFromGeo,
  DEFAULT_SCALE_EXPONENT,
  geoFrame,
  geoFromCanvas,
  geometryFrame,
  geometryShapes,
  shapesGeometry,
  type GeoCoordinates,
  type GeoFrame,
  type GeoGeometry,
  type GeometryImport,
  type GeoPosition,
  type Unrepresentable,
} from '@thomasfosterau/components/maps';
export type {
  BoundingBox,
  LngLat,
  MapCamera,
  MapEngine,
  MapEngineEvent,
  MapEngineEventFor,
  MapEngineEventName,
  MapEngineEvents,
  MapEngineOptions,
  MapEngineState,
  MapLayer,
  MapSource,
  MapStyle,
} from '@thomasfosterau/components/maps';
