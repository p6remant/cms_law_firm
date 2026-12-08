import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface LazyBlockProps {
  children: ReactNode;
  fallback?: ReactNode;
  rootMargin?: string;
  minHeightClassName?: string;
  immediate?: boolean;
}

/**
 * Viewport-gated wrapper using `IntersectionObserver` so below-the-fold heavy
 * blocks (maps, videos, carousels) delay both their lazy JS chunk execution and
 * external media requests until the visitor scrolls near them.
 */
export function LazyBlock({
  children,
  fallback,
  rootMargin = '300px',
  minHeightClassName = 'min-h-[240px]',
  immediate = false,
}: LazyBlockProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState<boolean>(
    () => immediate || typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (isVisible) {
      return;
    }

    const element = containerRef.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [isVisible, rootMargin]);

  if (isVisible) {
    return <>{children}</>;
  }

  return (
    <div ref={containerRef} className={`w-full ${minHeightClassName}`}>
      {fallback ?? (
        <div
          aria-hidden="true"
          className={`flex w-full items-center justify-center bg-slate-100/70 text-xs text-slate-400 ${minHeightClassName}`}
        >
          Loading section...
        </div>
      )}
    </div>
  );
}
