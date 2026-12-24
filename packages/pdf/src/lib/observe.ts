/** Which pages are near the viewport, and which one is most in view. */
export interface PageWatch {
  readonly observe: (element: HTMLElement, page: number) => () => void;
  readonly disconnect: () => void;
}

/**
 * Watches page elements inside `root`: `onnear` gets the pages within a
 * viewport's height of it, and `oncurrent` the page showing most.
 */
export function watchPages(
  root: HTMLElement,
  onnear: (pages: ReadonlySet<number>) => void,
  oncurrent: (page: number) => void,
): PageWatch {
  const pages = new Map<Element, number>();
  const near = new Set<number>();
  const ratios = new Map<number, number>();

  const nearby = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const page = pages.get(entry.target);
        if (page !== undefined) {
          if (entry.isIntersecting) near.add(page);
          else near.delete(page);
        }
      }
      onnear(new Set(near));
    },
    { root, rootMargin: '100% 0px' },
  );

  const shown = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const page = pages.get(entry.target);
        if (page !== undefined) ratios.set(page, entry.intersectionRatio);
      }
      const best = [...ratios].reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0]);
      if (best[1] > 0) oncurrent(best[0]);
    },
    { root, threshold: [0, 0.25, 0.5, 0.75, 1] },
  );

  return {
    observe: (element, page) => {
      pages.set(element, page);
      nearby.observe(element);
      shown.observe(element);
      return () => {
        pages.delete(element);
        ratios.delete(page);
        nearby.unobserve(element);
        shown.unobserve(element);
      };
    },
    disconnect: () => {
      nearby.disconnect();
      shown.disconnect();
    },
  };
}
