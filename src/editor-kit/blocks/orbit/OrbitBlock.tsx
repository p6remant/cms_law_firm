import { type CSSProperties, useEffect, useState } from 'react';
import type { PuckContext } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import type { OrbitBlockProps, OrbitItem } from '@/features/editor/types';

type OrbitBlockComponentProps = OrbitBlockProps & { puck?: PuckContext };

/** Ring radius as a share of the frame, leaving room for the item cards. */
const RING_RADIUS_PERCENT = 40;
const RING_CLASS =
  'pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full';
const CARD_CLASS =
  'group flex flex-col justify-center rounded-[10px] border border-(--orbit-line) bg-(--orbit-surface) px-5 py-4 text-left shadow-[0_10px_28px_rgba(25,25,25,0.08)] transition-colors hover:border-(--orbit-accent)';

function ringPosition(index: number, count: number): CSSProperties {
  const angle = (index / count) * 2 * Math.PI - Math.PI / 2;
  return {
    left: `${String(50 + RING_RADIUS_PERCENT * Math.cos(angle))}%`,
    top: `${String(50 + RING_RADIUS_PERCENT * Math.sin(angle))}%`,
    animationDelay: `${String(index * 0.7)}s`,
  };
}

function OrbitLink({ item, className }: { item: OrbitItem; className: string }) {
  return (
    <a href={item.href || undefined} className={className}>
      {item.number ? (
        <span className="block font-sans text-[11px] font-semibold tracking-[0.16em] text-(--orbit-accent)">
          {item.number}
        </span>
      ) : null}
      <span className="mt-1.5 block font-(family-name:--orbit-font) text-lg leading-snug font-semibold italic transition-colors group-hover:text-(--orbit-accent)">
        {item.label}
      </span>
    </a>
  );
}

/**
 * Practice hub: a filled centre link inside concentric rings, with a window of
 * floating item cards placed on the ring. The window advances on an interval on
 * the published page; small screens get a plain list instead.
 */
export function OrbitBlock({
  puck,
  centerEyebrow,
  centerLabel,
  centerHref,
  items,
  visibleCount,
  rotateIntervalMs,
  fontFamily,
  accentColor,
  textColor,
  surfaceColor,
  lineColor,
  layout,
}: OrbitBlockComponentProps) {
  const [offset, setOffset] = useState(0);
  const resolvedItems = Array.isArray(items) ? items : [];
  const count = Math.min(resolvedItems.length, Math.max(3, Math.round(visibleCount)));
  const rotates = !puck?.isEditing && rotateIntervalMs > 0 && resolvedItems.length > count;

  useEffect(() => {
    if (!rotates) return;
    const timer = window.setInterval(() => {
      setOffset((current) => (current + 1) % resolvedItems.length);
    }, rotateIntervalMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [resolvedItems.length, rotateIntervalMs, rotates]);

  const ring = Array.from(
    { length: count },
    (_, index) => resolvedItems[(offset + index) % resolvedItems.length]
  );
  const style = {
    '--orbit-accent': accentColor?.trim() || 'currentColor',
    '--orbit-surface': surfaceColor?.trim() || '#ffffff',
    '--orbit-line': lineColor?.trim() || 'rgb(0 0 0 / 0.1)',
    '--orbit-font': fontFamily?.trim() || 'inherit',
    color: textColor?.trim() || undefined,
  } as CSSProperties;

  return (
    <BlockLayout layout={layout}>
      <div style={style}>
        <div className="relative mx-auto hidden aspect-square w-full max-w-lg sm:block">
          <div
            aria-hidden="true"
            className={`${RING_CLASS} h-[78%] w-[78%] border border-(--orbit-accent) opacity-20`}
          />
          <div
            aria-hidden="true"
            className={`${RING_CLASS} h-[64%] w-[64%] border border-dashed border-(--orbit-accent) opacity-30`}
          />
          <div
            aria-hidden="true"
            className={`${RING_CLASS} h-[39%] w-[39%] bg-(--orbit-accent) opacity-10`}
          />
          <a
            href={centerHref || undefined}
            className="absolute top-1/2 left-1/2 z-10 flex h-[36%] w-[36%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-(--orbit-accent) p-4 text-center text-(--orbit-surface) shadow-[0_14px_34px_rgba(0,0,0,0.2)] transition-transform hover:scale-[1.03]"
          >
            <span className="text-[9.5px] font-medium tracking-[0.26em] uppercase opacity-85">
              {centerEyebrow}
            </span>
            <span className="mt-1.5 font-(family-name:--orbit-font) text-2xl leading-[1.15] whitespace-pre-line italic">
              {centerLabel}
            </span>
          </a>
          {ring.map((item, index) =>
            item ? (
              <div
                key={`${item.label}-${String(index)}`}
                className="animate-hero-float absolute z-20 w-48 -translate-x-1/2 -translate-y-1/2"
                style={ringPosition(index, count)}
              >
                <OrbitLink item={item} className={`${CARD_CLASS} min-h-24`} />
              </div>
            ) : null
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:hidden">
          {resolvedItems.map((item, index) => (
            <OrbitLink key={`${item.label}-${String(index)}`} item={item} className={CARD_CLASS} />
          ))}
        </div>
      </div>
    </BlockLayout>
  );
}
