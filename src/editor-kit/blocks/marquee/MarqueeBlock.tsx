import { Fragment } from 'react';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import type { MarqueeBlockProps } from '@/features/editor/types';
import { resolveTypographyStyle } from '@/features/editor/utils/style-utils';

/**
 * Scrolling ticker. The list renders twice so the `-50%` keyframe loops
 * seamlessly; hovering pauses it. The copy is decorative, so the duplicate is
 * hidden from assistive tech.
 */
export function MarqueeBlock({
  items,
  separator,
  durationSeconds,
  textTransform,
  layout,
  ...typography
}: MarqueeBlockProps) {
  const resolvedItems = Array.isArray(items) ? items : [];
  const run = (hidden: boolean) => (
    <div aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-6 pr-6">
      {resolvedItems.map((item, index) => (
        <Fragment key={`${item.number ?? ''}-${item.text}-${String(index)}`}>
          <span className="whitespace-nowrap">
            {item.number ? <span className="mr-2 opacity-70">{item.number}</span> : null}
            {item.text}
          </span>
          {separator ? <span aria-hidden="true">{separator}</span> : null}
        </Fragment>
      ))}
    </div>
  );

  return (
    <BlockLayout layout={layout}>
      <div
        className="overflow-hidden"
        style={{
          ...resolveTypographyStyle(typography),
          textTransform: textTransform === 'uppercase' ? 'uppercase' : undefined,
        }}
      >
        <div
          className="animate-marquee flex"
          style={{ animationDuration: `${String(Math.max(5, durationSeconds))}s` }}
        >
          {run(false)}
          {run(true)}
        </div>
      </div>
    </BlockLayout>
  );
}
