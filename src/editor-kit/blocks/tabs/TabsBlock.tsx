import { type CSSProperties, useId, useState } from 'react';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import { TAB_SLOT_KEYS, type TabSlotKey, type TabsBlockProps } from '@/features/editor/types';
import { cn } from '@/lib/utils';

type TabsContentProps = Omit<TabsBlockProps, TabSlotKey> & {
  [Key in TabSlotKey]?: SlotComponent;
};

type TabsBlockComponentProps = TabsContentProps & {
  id: string;
  puck: PuckContext;
};

const SMALL_HEADING_CLASS = 'text-xs font-medium tracking-[0.15em] uppercase';

/**
 * Tabbed panels. Each tab owns one slot, so panel content is real blocks (an
 * FAQ list, text, images). Side tabs render as a numbered list from `md` up,
 * with the active tab's description in a box below it.
 */
export function TabsBlock({
  puck,
  tabs,
  orientation,
  listHeading,
  descriptionHeading,
  fontFamily,
  activeColor,
  textColor,
  lineColor,
  layout,
  ...slots
}: TabsBlockComponentProps) {
  const baseId = useId();
  const [active, setActive] = useState(0);
  const visibleTabs = (Array.isArray(tabs) ? tabs : []).slice(0, TAB_SLOT_KEYS.length);
  const activeIndex = Math.min(active, Math.max(0, visibleTabs.length - 1));
  const activeTab = visibleTabs.at(activeIndex);
  const zone = TAB_SLOT_KEYS[activeIndex] ?? 'tab1';
  const Panel = slots[zone];
  const vertical = orientation === 'vertical';
  const style = {
    '--tabs-active': activeColor?.trim() || 'currentColor',
    '--tabs-line': lineColor?.trim() || 'rgb(0 0 0 / 0.12)',
    color: textColor?.trim() || undefined,
  } as CSSProperties;
  const description = activeTab?.description ? (
    <p className="text-sm leading-relaxed opacity-75">{activeTab.description}</p>
  ) : null;

  return (
    <BlockLayout layout={layout}>
      <div
        className={cn(
          'flex flex-col gap-8',
          vertical && 'md:grid md:grid-cols-[1fr_2fr] md:gap-12'
        )}
        style={style}
      >
        <div>
          {vertical && listHeading ? (
            <p className={cn(SMALL_HEADING_CLASS, 'mb-4 opacity-70')}>{listHeading}</p>
          ) : null}
          <div
            role="tablist"
            aria-orientation={vertical ? 'vertical' : 'horizontal'}
            className={cn(
              'flex gap-2 border-(--tabs-line)',
              vertical ? 'flex-col gap-0 border-t' : 'flex-wrap border-b pb-3'
            )}
            style={{ fontFamily: fontFamily?.trim() || undefined }}
          >
            {visibleTabs.map((tab, index) => {
              const selected = index === activeIndex;
              return (
                <button
                  key={`${tab.label}-${String(index)}`}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${String(index)}`}
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel`}
                  onClick={(event) => {
                    event.stopPropagation();
                    setActive(index);
                  }}
                  className={cn(
                    'text-left transition',
                    vertical
                      ? 'flex items-baseline justify-between gap-4 border-b border-(--tabs-line) px-3 py-4 text-lg'
                      : 'rounded-md border px-4 py-2 text-sm font-medium',
                    selected
                      ? 'border-(--tabs-active) bg-(--tabs-active) text-white'
                      : vertical
                        ? 'hover:bg-black/5'
                        : 'border-(--tabs-line) hover:border-(--tabs-active)'
                  )}
                >
                  {tab.label}
                  {vertical ? (
                    <span className="text-xs opacity-60">{String(index + 1).padStart(2, '0')}</span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {vertical && description ? (
            <div className="mt-6 border border-(--tabs-line) bg-white/60 p-4">
              {descriptionHeading ? (
                <p className={cn(SMALL_HEADING_CLASS, 'mb-1.5')}>{descriptionHeading}</p>
              ) : null}
              {description}
            </div>
          ) : null}
        </div>
        <div
          role="tabpanel"
          id={`${baseId}-panel`}
          aria-labelledby={`${baseId}-tab-${String(activeIndex)}`}
          className="min-w-0"
        >
          {!vertical && description ? <div className="mb-6">{description}</div> : null}
          {puck.isEditing ? (
            <PuckSlot key={zone} puck={puck} zone={zone} minEmptyHeight={120} />
          ) : Panel ? (
            <Panel />
          ) : null}
        </div>
      </div>
    </BlockLayout>
  );
}
