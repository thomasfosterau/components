import { expect, test } from 'vite-plus/test';

const sources = import.meta.glob<string>('../src/lib/**/*.svelte', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** The attributes written after `{...rest}` in the same tag, up to its closing `>`. */
function attributesAfter(source: string, from: number): string {
  let depth = 0;
  let at = from;
  for (; at < source.length; at++) {
    const char = source[at];
    if (char === '{') depth++;
    else if (char === '}') depth--;
    else if (char === '>' && depth === 0 && source[at - 1] !== '=') break;
  }
  return source.slice(from, at);
}

/** Each `on*` handler a component sets after `{...rest}` that would replace the caller's own. */
function droppedHandlers(source: string): string[] {
  const script = source.slice(0, source.lastIndexOf('</script>'));
  const props = script.indexOf('$props()');
  const destructured = props === -1 ? '' : script.slice(script.lastIndexOf('let {', props), props);
  const dropped: string[] = [];
  for (const spread of source.matchAll(/\{\.\.\.rest\}/g)) {
    const attributes = attributesAfter(source, spread.index + spread[0].length);
    const handlers = [
      ...attributes.matchAll(/(?:^|\s)(on[a-z]+)=/g),
      ...attributes.matchAll(/(?:^|\s)\{(on[a-z]+)\}/g),
    ].map((match) => match[1] ?? '');
    for (const handler of handlers) {
      const chained = source.includes(`rest.${handler}`);
      const omitted = script.includes(`'${handler}'`);
      // Destructured, the handler never reaches `rest`; the component calls it itself.
      const taken = new RegExp(`\\b${handler}\\b`).test(destructured);
      if (!chained && !omitted && !taken) dropped.push(handler);
    }
  }
  return dropped;
}

test('no component replaces a caller handler it accepts through `{...rest}`', () => {
  const offenders = Object.entries(sources).flatMap(([path, source]) =>
    droppedHandlers(source).map((handler) => `${path.replace('../src/lib/', '')}: ${handler}`),
  );
  expect(offenders).toEqual([]);
});

test('the scan finds a handler set after the spread', () => {
  const source = `<script>let { ...rest } = $props();</script>\n<button {...rest} onclick={go}></button>`;
  expect(droppedHandlers(source)).toEqual(['onclick']);
});
