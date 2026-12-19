/**
 * The Mapbox engine and static maps for `@thomasfosterau/components/maps`.
 * `DynamicMap` keeps the existing `accessToken` prop and accepts both Mapbox
 * and engine-neutral styles. `MapboxEngine.create` is the only runtime load of
 * `mapbox-gl` and its stylesheet. The plan editor, shape geometry and GeoJSON
 * seam are re-exported from the core `/maps` entry for compatibility.
 *
 * @module
 */

export { default as DynamicMap } from './DynamicMap.svelte';
export { default as Map } from './Map.svelte';
export { default as StaticMap } from './StaticMap.svelte';
export { MapEditor, MapShapeView } from '@thomasfosterau/components/maps';
export { createMapboxEngine, type MapboxEngine, type MapboxEngineOptions } from './engine.ts';
export { staticMapUrl, type StaticMapRequest, type StaticView } from './static-url.ts';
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
  MapEngine,
  MapEngineEvent,
  MapEngineEventFor,
  MapEngineEventName,
  MapEngineEvents,
  MapEngineOptions,
  MapEngineState,
  MapLayer,
  MapSource,
} from '@thomasfosterau/components/maps';
export type {
  BoundingBox,
  DynamicMapStyle,
  LngLat,
  MapCamera,
  MapStyle,
  NeutralMapStyle,
} from './types.ts';
