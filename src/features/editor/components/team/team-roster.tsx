import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import { useCarouselScroll } from '@/features/editor/hooks/useCarouselScroll';
import type { TeamRosterProps } from '@/features/editor/types';
import { cn } from '@/lib/utils';

type TeamRosterContentProps = Omit<TeamRosterProps, 'items'> & {
  items?: SlotComponent;
};

type TeamRosterComponentProps = TeamRosterContentProps & {
  id: string;
  puck: PuckContext;
};

/**
 * The slot element is the flex track: one card per view on mobile, two on
 * tablet and three on desktop. The card width lives on `TeamMember`, so the
 * track only has to supply the flow and the gap.
 */
const TRACK_CLASS = 'flex gap-6';
/**
 * The scroll viewport. `cms-scrollbar-hidden` keeps the native overflow
 * scrolling (wheel, trackpad, keyboard, arrows) while hiding the bar, which
 * would otherwise cut across the cards.
 */
const TRACK_SCROLL_CLASS =
  'mt-4 snap-x snap-mandatory overflow-x-auto cms-scrollbar-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black';
const CONTROL_CLASS =
  'inline-flex h-9 w-9 items-center justify-center border border-neutral-200 bg-neutral-50 text-neutral-900 transition hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black';
const DOT_CLASS = 'h-2 transition-all';
const DOT_ACTIVE_CLASS = 'w-6 bg-neutral-900';
const DOT_IDLE_CLASS = 'w-2 bg-neutral-300 hover:bg-neutral-400';

function CarouselControls({
  pageCount,
  page,
  onStep,
  onGoToPage,
}: {
  pageCount: number;
  page: number;
  onStep: (direction: -1 | 1) => void;
  onGoToPage: (index: number) => void;
}) {
  if (pageCount <= 1) return null;

  return (
    <>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          data-team-carousel-control="true"
          onClick={(event) => {
            event.stopPropagation();
            onStep(-1);
          }}
          disabled={page === 0}
          aria-label="Previous team members"
          className={cn(CONTROL_CLASS, page === 0 && 'cursor-not-allowed opacity-40')}
        >
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        </button>
        <button
          type="button"
          data-team-carousel-control="true"
          onClick={(event) => {
            event.stopPropagation();
            onStep(1);
          }}
          disabled={page === pageCount - 1}
          aria-label="Next team members"
          className={cn(CONTROL_CLASS, page === pageCount - 1 && 'cursor-not-allowed opacity-40')}
        >
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-6 flex items-center justify-center gap-2">
        {Array.from({ length: pageCount }).map((_, index) => (
          <button
            key={`team-dot-${String(index)}`}
            type="button"
            data-team-carousel-control="true"
            onClick={(event) => {
              event.stopPropagation();
              onGoToPage(index);
            }}
            aria-label={`Go to team page ${String(index + 1)}`}
            aria-current={index === page ? 'true' : undefined}
            className={cn(DOT_CLASS, index === page ? DOT_ACTIVE_CLASS : DOT_IDLE_CLASS)}
          />
        ))}
      </div>
    </>
  );
}

function TeamRosterPublic({ items }: TeamRosterContentProps) {
  const Items = items;
  const trackRef = useRef<HTMLDivElement>(null);
  const { pageCount, page, goToPage, step } = useCarouselScroll(trackRef);

  return (
    <div className="mt-8 w-full">
      <CarouselControls pageCount={pageCount} page={page} onStep={step} onGoToPage={goToPage} />
      <div
        ref={trackRef}
        // A scroll container is not focusable by default, so keyboard users
        // could not scroll the cards without this.
        tabIndex={0}
        role="group"
        aria-label="Team members"
        className={TRACK_SCROLL_CLASS}
      >
        {Items ? <Items className={TRACK_CLASS} /> : null}
      </div>
    </div>
  );
}

function TeamRosterEditor({ puck }: TeamRosterComponentProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const { pageCount, page, goToPage, step } = useCarouselScroll(trackRef);

  return (
    // The roster is an inline component, so it owns Puck's drag ref and must
    // fill the section: without `w-full` a centred section would shrink the
    // track to its control width.
    <div ref={puck.dragRef ?? undefined} className="mt-8 w-full">
      <CarouselControls pageCount={pageCount} page={page} onStep={step} onGoToPage={goToPage} />
      <div
        ref={trackRef}
        tabIndex={0}
        role="group"
        aria-label="Team members"
        className={TRACK_SCROLL_CLASS}
      >
        <PuckSlot puck={puck} zone="items" className={TRACK_CLASS} minEmptyHeight={160} />
      </div>
    </div>
  );
}

/**
 * Carousel shell of the Team preset.
 *
 * The slot is a horizontal scroll track, so every card stays a real block whose
 * copy is inline Text. Arrows and dots scroll the track; adding or removing
 * members from the inspector updates the page count. The roster owns the track
 * and stays out of both palettes.
 */
export function TeamRoster({ puck, ...props }: TeamRosterComponentProps) {
  if (!puck.isEditing) {
    return <TeamRosterPublic {...props} />;
  }
  return <TeamRosterEditor puck={puck} {...props} />;
}
