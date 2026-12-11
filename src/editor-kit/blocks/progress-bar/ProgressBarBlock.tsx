import { BlockLayout } from '@/features/editor/components/BlockLayout';
import type { ProgressBarBlockProps } from '@/features/editor/types';
import { clampPercent, resolveTypographyStyle } from '@/features/editor/utils/style-utils';

/** Labelled progress bar, e.g. a skill or success rate. */
export function ProgressBarBlock({
  label,
  percent,
  showValue,
  heightPx,
  barColor,
  trackColor,
  layout,
  ...typography
}: ProgressBarBlockProps) {
  const value = clampPercent(percent, 0);

  return (
    <BlockLayout layout={layout}>
      <div style={resolveTypographyStyle(typography)}>
        <div className="mb-2 flex items-baseline justify-between gap-4">
          <span>{label}</span>
          {showValue ? <span>{`${String(Math.round(value))}%`}</span> : null}
        </div>
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={value}
          className="w-full overflow-hidden rounded-full"
          style={{
            height: `${String(Math.max(1, heightPx))}px`,
            backgroundColor: trackColor?.trim() || 'rgb(0 0 0 / 0.1)',
          }}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${String(value)}%`,
              backgroundColor: barColor?.trim() || 'currentColor',
            }}
          />
        </div>
      </div>
    </BlockLayout>
  );
}
