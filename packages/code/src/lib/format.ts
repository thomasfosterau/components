/** `value` re-indented, or `undefined` when it isn't valid JSON. */
export function formatJson(value: string, indent = 2): string | undefined {
  try {
    return JSON.stringify(JSON.parse(value), null, indent);
  } catch {
    return undefined;
  }
}
