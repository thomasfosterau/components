import { describe, expect, test } from 'vite-plus/test';
import { watermarkTile } from '../../src/lib/ui/watermark.ts';

const svgOf = (url: string): string => decodeURIComponent(url.replace('data:image/svg+xml,', ''));

describe('watermarkTile', () => {
  test('escapes the text, so content cannot inject markup', () => {
    const svg = svgOf(
      watermarkTile({ lines: ['<script>alert("x")</script> & co'], rotate: 0, gap: [0, 0] }).url,
    );

    expect(svg).not.toContain('<script>');
    expect(svg).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; co');
  });

  test('puts each line in its own tspan, turned about the tile centre', () => {
    const tile = watermarkTile({
      lines: ['Confidential', 'ada@example.org'],
      rotate: -22,
      gap: [120, 120],
    });
    const svg = svgOf(tile.url);

    expect(svg.match(/<tspan/g)).toHaveLength(2);
    expect(svg).toContain(`rotate(-22 ${tile.width / 2} ${tile.height / 2})`);
  });

  test('grows the tile with the longest line and the number of lines', () => {
    const short = watermarkTile({ lines: ['Draft'], rotate: 0, gap: [120, 120] });
    const long = watermarkTile({
      lines: ['Confidential', 'ada@example.org'],
      rotate: 0,
      gap: [120, 120],
    });

    expect(long.width).toBeGreaterThan(short.width);
    expect(long.height).toBeGreaterThan(short.height);
  });
});
