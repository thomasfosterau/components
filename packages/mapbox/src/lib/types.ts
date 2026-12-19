/**
 * Mapbox style forms and the shared geographic types re-exported from core.
 *
 * @module @thomasfosterau/components-mapbox/types
 */

import type { MapStyle as NeutralMapStyle } from '@thomasfosterau/components/maps';

export type { BoundingBox, LngLat, MapCamera } from '@thomasfosterau/components/maps';
export type { NeutralMapStyle };

/** Which Mapbox style to draw, and who owns it. */
export interface MapStyle {
  /** The style's Mapbox account — `mapbox` for the stock styles. */
  readonly username: string;
  /** The style id — `streets-v12`, `outdoors-v12`, or a custom one. */
  readonly styleId: string;
}

export type DynamicMapStyle = MapStyle | NeutralMapStyle;

export const normalizeMapStyle = (style: DynamicMapStyle): NeutralMapStyle =>
  'kind' in style
    ? style
    : {
        kind: 'url',
        url: `mapbox://styles/${encodeURIComponent(style.username)}/${encodeURIComponent(style.styleId)}`,
      };
