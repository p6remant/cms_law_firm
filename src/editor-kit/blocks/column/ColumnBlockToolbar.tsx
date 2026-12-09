import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import type {
  ColumnBlockProps,
  ColumnsAlignItems,
  LayoutFieldProps,
} from '@/features/editor/types';
import { cn } from '@/lib/utils';
import {
  BOX_EQUAL_VALUE,
  BOX_FIT_VALUE,
  BOX_WIDTH_OPTIONS,
  resolveWidthValue,
} from '@/editor-kit/blocks/column/box-width';

type ColumnBlockToolbarProps = {
  horizontalAlign: ColumnsAlignItems;
  verticalAlign: ColumnsAlignItems;
  layout?: Partial<LayoutFieldProps>;
  onChange: (patch: Partial<ColumnBlockProps>) => void;
};

const HORIZONTAL_OPTIONS: { label: string; value: ColumnsAlignItems }[] = [
  { label: 'Left', value: 'start' },
  { label: 'Center', value: 'center' },
  { label: 'Right', value: 'end' },
  { label: 'Stretch', value: 'stretch' },
];

const VERTICAL_OPTIONS: { label: string; value: ColumnsAlignItems }[] = [
  { label: 'Top', value: 'start' },
  { label: 'Middle', value: 'center' },
  { label: 'Bottom', value: 'end' },
];

const MENU_GROUP_LABEL_CLASS = 'pb-1 text-[11px] font-medium text-neutral-400';

function OptionRow<T extends string>({
  label,
  options,
  value,
  onSelect,
}: {
  label: string;
  options: { label: string; value: T }[];
  value: T;
  onSelect: (next: T) => void;
}) {
  return (
    <div>
      <p className={MENU_GROUP_LABEL_CLASS}>{label}</p>
      <div className="flex gap-1" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => {
              onSelect(option.value);
            }}
            className={cn(
              'inline-flex h-7 flex-1 items-center justify-center rounded px-1 text-[11px] font-medium transition',
              value === option.value
                ? FLOATING_TOOLBAR_ACTIVE_CLASS
                : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Alignment and width panel for a Box cell. Reorder, duplicate and delete live
 * on the cell's floating toolbar, so this panel only holds the properties that
 * would crowd it out.
 */
export function ColumnBlockToolbar({
  horizontalAlign,
  verticalAlign,
  layout,
  onChange,
}: ColumnBlockToolbarProps) {
  const widthValue = resolveWidthValue(layout);

  const applyWidth = (next: string) => {
    if (next === BOX_EQUAL_VALUE) {
      onChange({ layout: { ...layout, grow: true, fitContent: false } });
      return;
    }
    if (next === BOX_FIT_VALUE) {
      onChange({ layout: { ...layout, grow: false, fitContent: true } });
      return;
    }
    const numeric = Number(next);
    onChange({
      layout: {
        ...layout,
        grow: false,
        widthPercent: Number.isFinite(numeric) ? numeric : 100,
        fitContent: false,
        marginLeftPercent: undefined,
      },
    });
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <OptionRow
        label="Horizontal"
        options={HORIZONTAL_OPTIONS}
        value={horizontalAlign}
        onSelect={(next) => {
          onChange({ horizontalAlign: next });
        }}
      />

      <OptionRow
        label="Vertical"
        options={VERTICAL_OPTIONS}
        value={verticalAlign}
        onSelect={(next) => {
          onChange({ verticalAlign: next });
        }}
      />

      <label className="flex flex-col gap-1">
        <span className={MENU_GROUP_LABEL_CLASS}>Width</span>
        <select
          aria-label="Box width"
          value={widthValue}
          onChange={(event) => {
            applyWidth(event.target.value);
          }}
          className={cn(FLOATING_TOOLBAR_FIELD_CLASS, 'w-full tabular-nums')}
        >
          <option value={BOX_EQUAL_VALUE}>Equal share</option>
          {BOX_WIDTH_OPTIONS.map((width) => (
            <option key={width} value={String(width)}>
              {width}%
            </option>
          ))}
          {widthValue !== BOX_EQUAL_VALUE &&
          widthValue !== BOX_FIT_VALUE &&
          !BOX_WIDTH_OPTIONS.some((width) => String(width) === widthValue) ? (
            <option value={widthValue}>{widthValue}%</option>
          ) : null}
          <option value={BOX_FIT_VALUE}>Fit</option>
        </select>
      </label>
    </div>
  );
}
