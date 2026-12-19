/**
 * The shapes the map components share.
 *
 * @module @thomasfosterau/components/maps/types
 */

/** A WGS 84 position. */
export interface LngLat {
  /** −180…180. */
  readonly longitude: number;
  /** −85.0511…85.0511 (the Web Mercator limit). */
  readonly latitude: number;
}

/** A geographic box, given by its south-west (`min`) and north-east (`max`) corners. */
export interface BoundingBox {
  readonly min: LngLat;
  readonly max: LngLat;
}

/** An engine-neutral style location. */
export interface MapStyle {
  readonly kind: 'url';
  readonly url: string;
}

/** A map camera: where it is centred, how far it is zoomed, and optionally its bearing and pitch. */
export interface MapCamera {
  readonly centre: LngLat;
  /** 0…22; fractional levels are rounded to two places by the static API. */
  readonly zoom: number;
  /** Degrees clockwise from north. */
  readonly bearing?: number | undefined;
  /** Degrees of tilt, 0…60. */
  readonly pitch?: number | undefined;
}
