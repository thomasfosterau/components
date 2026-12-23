const block = (west: number, south: number) => ({
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [west, south],
        [west + 0.008, south],
        [west + 0.008, south + 0.005],
        [west, south + 0.005],
        [west, south],
      ],
    ],
  },
});

/** A grid of city blocks: a complete MapLibre style with no tiles to fetch. */
export const style = {
  kind: 'url',
  url: `data:application/json,${encodeURIComponent(
    JSON.stringify({
      version: 8,
      sources: {
        blocks: {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: Array.from({ length: 100 }, (_unused, index) =>
              block(144.91 + (index % 10) * 0.01, -37.85 + Math.floor(index / 10) * 0.007),
            ),
          },
        },
      },
      layers: [
        { id: 'streets', type: 'background', paint: { 'background-color': '#ffffff' } },
        { id: 'blocks', type: 'fill', source: 'blocks', paint: { 'fill-color': '#dde5d0' } },
      ],
    }),
  )}`,
} as const;

export const camera = { centre: { longitude: 144.963, latitude: -37.814 }, zoom: 13 };
