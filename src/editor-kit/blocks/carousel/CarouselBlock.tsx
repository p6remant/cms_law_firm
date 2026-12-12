import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import { useCarouselScroll } from '@/features/editor/hooks/useCarouselScroll';
import type { CarouselBlockProps } from '@/features/editor/types';
import { cn } from '@/lib/utils';

type CarouselContentProps = Omit<CarouselBlockProps, 'items'> & {
  items?: SlotComponent;
};

type CarouselBlockComponentProps = CarouselContentProps & {
  id: string;
  puck: PuckContext;
};

/**
 * Every direct child of the track is one card. Cards fill the width on mobile
 * and share it `perView` ways from `md` up, through `--carousel-card`.
 */
const TRACK_CLASS =
  'flex [&>*]:shrink-0 [&>*]:basis-full [&>*]:snap-start md:[&>*]:basis-(--carousel-card)';
const VIEWPORT_CLASS = 'snap-x snap-mandatory overflow-x-auto cms-scrollbar-hidden';
const CONTROL_CLASS =
  'inline-flex h-10 w-10 items-center justify-center rounded-full border border-current/30 transition hover:bg-current/10 disabled:cursor-not-allowed disabled:opacity-40';

function trackStyle(perView: number, gap: number): CSSProperties {
  return {
    gap: `${String(gap)}px`,
    '--carousel-card': `calc((100% - ${String((perView - 1) * gap)}px) / ${String(perView)})`,
  } as CSSProperties;
}

function CarouselFrame({
  perView,
  gap,
  autoplayMs,
  showArrows,
  showDots,
  controlsColor,
  layout,
  renderTrack,
}: CarouselContentProps & { renderTrack: (className: string, style: CSSProperties) => ReactNode }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const { pageCount, page, goToPage, step } = useCarouselScroll(viewportRef);

  useEffect(() => {
    if (autoplayMs <= 0 || pageCount <= 1) return;
    const timer = window.setInterval(() => {
      goToPage(page >= pageCount - 1 ? 0 : page + 1);
    }, autoplayMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [autoplayMs, goToPage, page, pageCount]);

  const hasControls = pageCount > 1;
  const color = controlsColor?.trim() || undefined;

  return (
    <BlockLayout layout={layout}>
      <div
        ref={viewportRef}
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        className={VIEWPORT_CLASS}
      >
        {renderTrack(TRACK_CLASS, trackStyle(perView, gap))}
      </div>
      {hasControls && (showArrows || showDots) ? (
        <div className="mt-6 flex items-center justify-center gap-4" style={{ color }}>
          {showArrows ? (
            <button
              type="button"
              aria-label="Previous slide"
              disabled={page === 0}
              onClick={() => {
                step(-1);
              }}
              className={CONTROL_CLASS}
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            </button>
          ) : null}
          {showDots ? (
            <div className="flex items-center gap-2">
              {Array.from({ length: pageCount }, (_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`Go to slide ${String(index + 1)}`}
                  aria-current={index === page ? 'true' : undefined}
                  onClick={() => {
                    goToPage(index);
                  }}
                  className={cn(
                    'h-2 rounded-full bg-current transition-all',
                    index === page ? 'w-6' : 'w-2 opacity-30'
                  )}
                />
              ))}
            </div>
          ) : null}
          {showArrows ? (
            <button
              type="button"
              aria-label="Next slide"
              disabled={page === pageCount - 1}
              onClick={() => {
                step(1);
              }}
              className={CONTROL_CLASS}
            >
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ) : null}
    </BlockLayout>
  );
}

/**
 * Carousel block: a horizontal scroll track whose cards are any blocks, so
 * testimonials or case studies stay fully editable. Autoplay only runs on the
 * published page.
 */
export function CarouselBlock({ puck, items, ...props }: CarouselBlockComponentProps) {
  if (!puck.isEditing) {
    const Items = items;
    return (
      <CarouselFrame
        {...props}
        renderTrack={(className, style) =>
          Items ? <Items className={className} style={style} /> : null
        }
      />
    );
  }

  return (
    <CarouselFrame
      {...props}
      autoplayMs={0}
      renderTrack={(className, style) => (
        <PuckSlot
          puck={puck}
          zone="items"
          className={className}
          style={style}
          minEmptyHeight={160}
        />
      )}
    />
  );
}
