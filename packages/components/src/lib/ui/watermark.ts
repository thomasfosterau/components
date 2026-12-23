/** A watermark's tile: an SVG of the mark, and the size it repeats at. */
export interface WatermarkTile {
  /** The tile as a `data:` URL, for a CSS `mask-image` or `background-image`. */
  readonly url: string;
  /** The tile's width in CSS pixels. */
  readonly width: number;
  /** The tile's height in CSS pixels. */
  readonly height: number;
}

/** What {@link watermarkTile} draws. */
export interface WatermarkTileOptions {
  /** The mark's lines of text. */
  readonly lines: ReadonlyArray<string>;
  /** Degrees to turn the text; negative turns it anticlockwise. */
  readonly rotate: number;
  /** The space between marks, `[x, y]`, in CSS pixels. */
  readonly gap: readonly [number, number];
  /** The text's size in CSS pixels. @defaultValue `16` */
  readonly fontSize?: number;
}

const XML_ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};

const escapeXml = (text: string): string => text.replace(/[&<>"']/g, (c) => XML_ESCAPES[c] ?? c);

/**
 * One tile of a text watermark: the lines centred and turned by `rotate`,
 * with `gap` of space around them. The text is opaque black, so the tile
 * works as a CSS mask over any colour. Its width is estimated from the
 * longest line, since nothing is measured, so it works in SSR.
 */
export const watermarkTile = ({
  lines,
  rotate,
  gap,
  fontSize = 16,
}: WatermarkTileOptions): WatermarkTile => {
  const lineHeight = fontSize * 1.4;
  const longest = lines.reduce((max, line) => Math.max(max, line.length), 0);
  const width = Math.ceil(longest * fontSize * 0.6 + gap[0]);
  const height = Math.ceil(lines.length * lineHeight + gap[1]);
  const top = height / 2 - ((lines.length - 1) * lineHeight) / 2;
  const tspans = lines
    .map(
      (line, index) =>
        `<tspan x="${width / 2}" y="${top + index * lineHeight}">${escapeXml(line)}</tspan>`,
    )
    .join('');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
    `<text transform="rotate(${rotate} ${width / 2} ${height / 2})" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="${fontSize}">` +
    `${tspans}</text></svg>`;
  return { url: `data:image/svg+xml,${encodeURIComponent(svg)}`, width, height };
};
