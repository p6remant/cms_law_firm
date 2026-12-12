import { type RefObject, useCallback, useEffect, useState } from 'react';

/**
 * Page count and active page of a horizontal scroll track. Reading the DOM
 * instead of slicing the slot keeps every card a real block: nothing is removed
 * from the tree, the track simply scrolls.
 */
export function useCarouselScroll(trackRef: RefObject<HTMLDivElement | null>) {
  const [pageCount, setPageCount] = useState(1);
  const [page, setPage] = useState(0);

  const sync = useCallback(() => {
    const element = trackRef.current;
    if (!element) return;

    const width = element.clientWidth;
    if (width <= 0) return;

    // One pixel of tolerance absorbs sub-pixel rounding, which would otherwise
    // report a second page for content that fits exactly.
    const pages = Math.max(1, Math.ceil((element.scrollWidth - 1) / width));
    const maxScroll = element.scrollWidth - width;
    setPageCount(pages);
    // The last page is the scroll end, not `clientWidth` steps away: with three
    // cards visible a four-card row only scrolls a third of a page.
    setPage(
      pages > 1 && maxScroll > 0
        ? Math.min(pages - 1, Math.round((element.scrollLeft / maxScroll) * (pages - 1)))
        : 0
    );
  }, [trackRef]);

  useEffect(() => {
    const element = trackRef.current;
    if (!element) return;

    sync();

    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        sync();
      });
    };

    element.addEventListener('scroll', onScroll, { passive: true });

    // Viewport changes and inspector insert/remove both change the page count.
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(sync);
    resize?.observe(element);
    const mutation = typeof MutationObserver === 'undefined' ? null : new MutationObserver(sync);
    mutation?.observe(element, { childList: true, subtree: true });

    return () => {
      element.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
      resize?.disconnect();
      mutation?.disconnect();
    };
  }, [sync, trackRef]);

  const goToPage = useCallback(
    (index: number) => {
      const element = trackRef.current;
      if (!element) return;
      const maxScroll = element.scrollWidth - element.clientWidth;
      const ratio = pageCount > 1 ? index / (pageCount - 1) : 0;
      element.scrollTo({ left: ratio * maxScroll, behavior: 'smooth' });
    },
    [pageCount, trackRef]
  );

  const step = useCallback(
    (direction: -1 | 1) => {
      const element = trackRef.current;
      if (!element) return;
      element.scrollBy({ left: direction * element.clientWidth, behavior: 'smooth' });
    },
    [trackRef]
  );

  return { pageCount, page, goToPage, step };
}
