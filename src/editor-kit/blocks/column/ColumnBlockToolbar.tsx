import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
} from 'lucide-react';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_DIVIDER_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
  FLOATING_TOOLBAR_ICON_BUTTON_CLASS,
  FLOATING_TOOLBAR_LABEL_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import type {
  ColumnBlockProps,
  ColumnsAlignItems,
  LayoutFieldProps,
} from '@/features/editor/types';
import { cn } from '@/lib/utils';

type ColumnBlockToolbarProps = {
  horizontalAlign: ColumnsAlignItems;
  verticalAlign: ColumnsAlignItems;
  gap: number;
  layout?: Partial<LayoutFieldProps>;
  onChange: (patch: Partial<ColumnBlockProps>) => void;
};

const HORIZONTAL: { value: ColumnsAlignItems; icon: typeof AlignStartHorizontal; label: string }[] =
  [
    { value: 'start', icon: AlignStartHorizontal, label: 'Align left' },
    { value: 'center', icon: AlignCenterHorizontal, label: 'Align center' },
    { value: 'end', icon: AlignEndHorizontal, label: 'Align right' },
    { value: 'stretch', icon: AlignStartHorizontal, label: 'Stretch width' },
  ];

const VERTICAL: { value: ColumnsAlignItems; icon: typeof AlignStartVertical; label: string }[] = [
  { value: 'start', icon: AlignStartVertical, label: 'Align top' },
  { value: 'center', icon: AlignCenterVertical, label: 'Align middle' },
  { value: 'end', icon: AlignEndVertical, label: 'Align bottom' },
];

const WIDTH_PRESETS = [100, 75, 50, 33, 25];

export function ColumnBlockToolbar({
  horizontalAlign,
  verticalAlign,
  gap,
  layout,
  onChange,
}: ColumnBlockToolbarProps) {
  return (
    <>
      <div className="flex items-center gap-0.5" role="group" aria-label="Horizontal alignment">
        {HORIZONTAL.map((option) => {
          const Icon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              aria-label={option.label}
              title={option.label}
              onClick={() => {
                onChange({ horizontalAlign: option.value });
              }}
              className={cn(
                FLOATING_TOOLBAR_ICON_BUTTON_CLASS,
                horizontalAlign === option.value && FLOATING_TOOLBAR_ACTIVE_CLASS
              )}
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-0.5" role="group" aria-label="Vertical alignment">
        {VERTICAL.map((option) => {
          const Icon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              aria-label={option.label}
              title={option.label}
              onClick={() => {
                onChange({ verticalAlign: option.value });
              }}
              className={cn(
                FLOATING_TOOLBAR_ICON_BUTTON_CLASS,
                verticalAlign === option.value && FLOATING_TOOLBAR_ACTIVE_CLASS
              )}
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          );
        })}
      </div>

      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Gap</span>
        <input
          type="number"
          min={0}
          max={64}
          step={1}
          aria-label="Column gap in pixels"
          value={gap}
          onChange={(event) => {
            const next = Number(event.target.value);
            onChange({ gap: Number.isFinite(next) ? Math.min(64, Math.max(0, next)) : 0 });
          }}
          className={cn('w-14', FLOATING_TOOLBAR_FIELD_CLASS)}
        />
      </label>

      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <div className="flex items-center gap-0.5" role="group" aria-label="Column width">
        {WIDTH_PRESETS.map((width) => (
          <button
            key={width}
            type="button"
            aria-label={`Set column width to ${String(width)} percent`}
            title={`${String(width)}%`}
            onClick={() => {
              onChange({
                layout: {
                  ...layout,
                  widthPercent: width,
                  fitContent: false,
                },
              });
            }}
            className={cn(
              FLOATING_TOOLBAR_ICON_BUTTON_CLASS,
              'w-auto px-1 text-[10px] tabular-nums',
              layout &&
                layout.widthPercent === width &&
                layout.fitContent !== true &&
                FLOATING_TOOLBAR_ACTIVE_CLASS
            )}
          >
            {width}%
          </button>
        ))}
        <button
          type="button"
          aria-label="Fit column to content"
          title="Fit to content"
          onClick={() => {
            onChange({
              layout: { ...layout, fitContent: true },
            });
          }}
          className={cn(
            FLOATING_TOOLBAR_ICON_BUTTON_CLASS,
            'w-auto px-1 text-[10px]',
            layout?.fitContent && FLOATING_TOOLBAR_ACTIVE_CLASS
          )}
        >
          Fit
        </button>
      </div>
    </>
  );
}
