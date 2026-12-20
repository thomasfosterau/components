const SAFE_SCHEME = /^(?:https?|mailto|tel):/i;
const ANY_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

const trimmed = (text: string, index: number): boolean => text.charCodeAt(index) <= 0x20;

const stripEnds = (text: string): string => {
  let start = 0;
  let end = text.length;
  while (start < end && trimmed(text, start)) start += 1;
  while (end > start && trimmed(text, end - 1)) end -= 1;
  return text.slice(start, end);
};

export const safeNetworkHref = (value: string): string | undefined => {
  const cleaned = stripEnds(value.replaceAll(/[\t\n\r]/g, ''));
  if (SAFE_SCHEME.test(cleaned)) return cleaned;
  return ANY_SCHEME.test(cleaned) ? undefined : cleaned;
};
