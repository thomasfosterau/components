import * as GeoJson from '@thomasfosterau/effect-ext/GeoJson';
import * as Option from 'effect/Option';
import * as Schema from 'effect/Schema';
import type { GeoGeometry } from './geojson.ts';

const Positions = Schema.Array(GeoJson.Position);
const Rings = Schema.Array(Positions);

/**
 * The geometries the editor reads. Looser than `GeoJson.Geometry`, which
 * refuses a ring that is not closed: such a ring is imported, and repaired on
 * the way out.
 */
const EditableGeometry = Schema.Union([
  Schema.Struct({ type: Schema.tag('Point'), coordinates: GeoJson.Position }),
  Schema.Struct({ type: Schema.tag('MultiPoint'), coordinates: Positions }),
  Schema.Struct({ type: Schema.tag('LineString'), coordinates: Positions }),
  Schema.Struct({ type: Schema.tag('MultiLineString'), coordinates: Rings }),
  Schema.Struct({ type: Schema.tag('Polygon'), coordinates: Rings }),
  Schema.Struct({ type: Schema.tag('MultiPolygon'), coordinates: Schema.Array(Rings) }),
]).pipe(Schema.toTaggedUnion('type'));

const decodeGeometry = Schema.decodeUnknownOption(EditableGeometry);

/** A geometry's outlines, one per shape the editor will make, and what was refused. */
export interface Outlines {
  readonly outlines: readonly (readonly GeoJson.Position[])[];
  readonly refused: readonly ('interior-ring' | 'malformed')[];
}

/**
 * Each polygon's exterior ring, and whether any interior ones had to be left
 * behind — the one place a bed with a hole is noticed.
 */
const exteriorRings = (
  polygons: readonly (readonly (readonly GeoJson.Position[])[])[],
): Outlines => ({
  outlines: polygons.flatMap((rings) => rings.slice(0, 1)),
  refused: polygons.some((rings) => rings.length > 1) ? ['interior-ring'] : [],
});

/**
 * The geometry as a flat list of outlines, alongside what had to be refused.
 *
 * Decoded rather than trusted, because `GeoGeometry` doesn't tie
 * the nesting depth to `type`: a `Polygon` holding a bare position satisfies it.
 */
export const outlinesOf = (geometry: GeoGeometry): Outlines =>
  Option.match(decodeGeometry(geometry), {
    onNone: (): Outlines => ({ outlines: [], refused: ['malformed'] }),
    onSome: EditableGeometry.match({
      Point: ({ coordinates }): Outlines => ({ outlines: [[coordinates]], refused: [] }),
      MultiPoint: ({ coordinates }): Outlines => ({
        outlines: coordinates.map((position) => [position]),
        refused: [],
      }),
      LineString: ({ coordinates }): Outlines => ({ outlines: [coordinates], refused: [] }),
      MultiLineString: ({ coordinates }): Outlines => ({ outlines: coordinates, refused: [] }),
      Polygon: ({ coordinates }) => exteriorRings([coordinates]),
      MultiPolygon: ({ coordinates }) => exteriorRings(coordinates),
    }),
  });
