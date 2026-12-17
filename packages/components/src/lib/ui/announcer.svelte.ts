/**
 * The message a `LiveRegion` reads. Assigning the same string to a `$state`
 * changes nothing in the DOM, so a screen reader would stay silent the second
 * time; `say` alternates a trailing no-break space on a repeat instead, so
 * the region's text always changes. Unlike clearing and flushing, that is
 * safe anywhere, mid-handler or inside an effect, and never re-renders early.
 */
export class Announcer {
  /** What the region shows now. */
  message = $state('');

  /** Announce `text`; the same text twice in a row is announced twice. */
  say(text: string): void {
    this.message = this.message === text ? `${text}\u00A0` : text;
  }

  /** Empty the region without announcing anything. */
  clear(): void {
    this.message = '';
  }
}
