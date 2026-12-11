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
  const run = (hidden: boolean) => (
    <div aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-6 pr-6">
      {items.map((item, index) => (
        <Fragment key={`${item.text}-${String(index)}`}>
          <span className="whitespace-nowrap">{item.text}</span>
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
