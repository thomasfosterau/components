/**
 * Every navigable URL a component renders (`href`, `action`, `formaction`)
 * must come from `safeHref` / `resolveSafeHref`, a fixed-scheme template, or
 * a name bound to one of those, so caller data can't reach the DOM as a
 * `javascript:` URL. Library components (`Link`, `MenuItem`, …) check their
 * own; third-party ones (`NavigationMenu.Link`) are checked at the call site.
 */
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'svelte/compiler';
import { expect, test } from 'vite-plus/test';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const files = globSync('*/src/lib/**/*.svelte', { cwd: root });

const URL_ATTRIBUTES: ReadonlySet<string> = new Set(['href', 'action', 'formaction', 'xlink:href']);
const CHECKERS: ReadonlySet<string> = new Set(['safeHref', 'resolveSafeHref']);
/** Prefixes a static URL may start with; anything else could be a scheme. */
const SAFE_PREFIX = /^(?:[#/?]|https?:\/\/|mailto:|tel:)/i;

interface Node {
  readonly type: string;
  readonly start: number;
  readonly [key: string]: unknown;
}

const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && 'type' in value && typeof value.type === 'string';

/** The nodes in `value`, when it is an array. */
const nodes = (value: unknown): Node[] => (Array.isArray(value) ? value.filter(isNode) : []);

/** Visit every node under `value`, depth first. */
function walk(value: unknown, visit: (node: Node) => void): void {
  if (Array.isArray(value)) {
    for (const item of value) walk(item, visit);
    return;
  }
  if (typeof value !== 'object' || value === null) return;
  if (isNode(value)) visit(value);
  for (const [key, child] of Object.entries(value)) {
    if (key !== 'parent' && key !== 'metadata') walk(child, visit);
  }
}

/** The identifier name of `value`, if it is an `Identifier` node. */
const nameOf = (value: unknown): string | undefined =>
  isNode(value) && value.type === 'Identifier' ? String(value['name']) : undefined;

/** Whether a call can only produce a checked URL. */
function isCheckedCall(node: Node, checked: ReadonlySet<string>): boolean {
  const callee = node['callee'];
  const [first] = nodes(node['arguments']);
  const name = nameOf(callee);
  if (name !== undefined) {
    if (CHECKERS.has(name) || checked.has(name)) return true;
    return name === '$derived' && isChecked(first, checked);
  }
  if (!isNode(callee) || callee.type !== 'MemberExpression') return false;
  const property = nameOf(callee['property']);
  // `$derived.by(fn)` is what `fn` returns.
  if (nameOf(callee['object']) === '$derived' && property === 'by')
    return isChecked(first, checked);
  // `context.href(x)` resolves an already checked path.
  return property === 'href' && isChecked(first, checked);
}

/** Whether `expression` can only produce a checked URL, given the names already known to be checked. */
function isChecked(expression: unknown, checked: ReadonlySet<string>): boolean {
  if (!isNode(expression)) return false;
  const node = expression;
  switch (node.type) {
    case 'Identifier': {
      const name = String(node['name']);
      return name === 'undefined' || checked.has(name);
    }
    case 'Literal': {
      const value = node['value'];
      return value === null || (typeof value === 'string' && SAFE_PREFIX.test(value));
    }
    case 'TemplateLiteral': {
      const [quasi] = nodes(node['quasis']);
      const value = quasi?.['value'];
      const cooked =
        typeof value === 'object' && value !== null && 'cooked' in value ? value.cooked : '';
      return SAFE_PREFIX.test(String(cooked));
    }
    case 'ConditionalExpression':
      return isChecked(node['consequent'], checked) && isChecked(node['alternate'], checked);
    case 'LogicalExpression':
      return isChecked(node['left'], checked) && isChecked(node['right'], checked);
    case 'ArrowFunctionExpression':
    case 'FunctionExpression': {
      const body = node['body'];
      return isNode(body) && body.type === 'BlockStatement'
        ? returnsChecked(body, checked)
        : isChecked(body, checked);
    }
    case 'CallExpression':
      return isCheckedCall(node, checked);
    default:
      return false;
  }
}

/** Whether every `return` in a function body returns a checked URL. */
function returnsChecked(body: unknown, checked: ReadonlySet<string>): boolean {
  const returned: unknown[] = [];
  walk(body, (node) => {
    if (node.type === 'ReturnStatement') returned.push(node['argument']);
  });
  return returned.length > 0 && returned.every((value) => isChecked(value, checked));
}

/** Names bound, in the script or by a `{const}` tag, to a checked value; repeated until nothing changes. */
function checkedNames(ast: unknown): Set<string> {
  const declarators: Node[] = [];
  walk(ast, (node) => {
    if (node.type === 'VariableDeclarator') declarators.push(node);
  });
  const checked = new Set<string>();
  let grew = true;
  while (grew) {
    grew = false;
    for (const declarator of declarators) {
      const name = nameOf(declarator['id']);
      if (name === undefined || checked.has(name)) continue;
      if (isChecked(declarator['init'], checked)) {
        checked.add(name);
        grew = true;
      }
    }
  }
  return checked;
}

/** Whether a template attribute value (an expression, or text and expressions) is checked. */
function isCheckedValue(value: unknown, checked: ReadonlySet<string>): boolean {
  if (value === true) return true;
  if (isNode(value))
    return value.type === 'ExpressionTag' && isChecked(value['expression'], checked);
  if (!Array.isArray(value) || value.length === 0) return false;
  const [first] = nodes(value);
  if (first?.type === 'Text') {
    const text = String(first['data']);
    return SAFE_PREFIX.test(text) || !/^\s*[a-z][a-z0-9+.-]*:/i.test(text);
  }
  return value.length === 1 && isCheckedValue(first, checked);
}

/** Lines of `source` that render a URL attribute nothing checked. */
function uncheckedUrls(source: string): string[] {
  const ast = parse(source, { modern: true });
  const checked = checkedNames(ast);
  const found: string[] = [];
  walk(ast.fragment, (node) => {
    const name = String(node['name']);
    // `<link>` and SVG `<image>` fetch their URL but never navigate to it.
    const element = node.type === 'RegularElement' && name !== 'link' && name !== 'image';
    const foreign = node.type === 'Component' && name.includes('.');
    if (!element && !foreign) return;
    for (const attribute of nodes(node['attributes'])) {
      if (attribute.type !== 'Attribute' || !URL_ATTRIBUTES.has(String(attribute['name'])))
        continue;
      if (isCheckedValue(attribute['value'], checked)) continue;
      const line = source.slice(0, attribute.start).split('\n').length;
      found.push(`line ${line}: ${source.slice(attribute.start, Number(attribute['end']))}`);
    }
  });
  return found;
}

test('finds the component files', () => {
  expect(files.length).toBeGreaterThan(100);
});

test.each(files)('%s renders no URL attribute that bypasses safeHref', (file) => {
  expect(uncheckedUrls(readFileSync(root + file, 'utf8'))).toEqual([]);
});

test('flags URLs that skip the check and accepts those that pass it', () => {
  const source = `<script lang="ts">
  import { resolveSafeHref, safeHref } from './safe-href.ts';
  let { href, other, action, id } = $props();
  const resolved = $derived(resolveSafeHref(href, false, (path) => context.href(path)));
  const linkTo = (n: number) => (n > 0 ? safeHref(other) : undefined);
</script>
<a href={context.href(href)}>a</a>
<a {href}>b</a>
<form {action}></form>
<a href={resolved}>c</a>
<a href={linkTo(1)}>d</a>
<a href={\`#ref-\${id}\`}>e</a>
<a href="/static/{id}">f</a>
<button formaction={safeHref(action)}>g</button>
{#each [href] as item}
  {const safe = $derived(safeHref(item))}
  <a href={context.href(safe)}>h</a>
{/each}
<Bits.Link href={other}>i</Bits.Link>
<Link href={other}>j</Link>
<link rel="alternate" href={other} />
<a href="javascript:alert(1)">k</a>
<a href="books/{id}">l</a>`;
  expect(uncheckedUrls(source).map((entry) => entry.split(':')[0])).toEqual([
    'line 7',
    'line 8',
    'line 9',
    'line 19',
    'line 22',
  ]);
});
