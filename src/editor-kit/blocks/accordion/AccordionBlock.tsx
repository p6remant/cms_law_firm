import { useId, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Minus, Plus } from 'lucide-react';
import { type PuckContext, createUsePuck, useGetPuck } from '@puckeditor/core';

const usePuckSelector = createUsePuck();
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FloatingBlockToolbar,
} from '@/features/editor/components/FloatingBlockToolbar';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type {
  AccordionGroupBlockProps,
  AccordionIcon,
  AccordionItem,
} from '@/features/editor/types';
import { cn } from '@/lib/utils';

type AccordionBlockComponentProps = AccordionGroupBlockProps & {
  id: string;
  puck: PuckContext;
};

const ICON_OPTIONS: { label: string; value: AccordionIcon }[] = [
  { label: 'Chevron', value: 'chevron' },
  { label: 'Plus / minus', value: 'plus-minus' },
  { label: 'Arrow', value: 'arrow' },
];

function normalizeItems(value: unknown): AccordionItem[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is AccordionItem =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as AccordionItem).label === 'string' &&
      typeof (item as AccordionItem).description === 'string'
  );
}

function resolveIcon(value: unknown): AccordionIcon {
  return value === 'plus-minus' || value === 'arrow' ? value : 'chevron';
}

function AccordionIconMark({ icon, open }: { icon: AccordionIcon; open: boolean }) {
  if (icon === 'plus-minus') {
    return open ? (
      <Minus aria-hidden="true" className="h-4 w-4" />
    ) : (
      <Plus aria-hidden="true" className="h-4 w-4" />
    );
  }
  if (icon === 'arrow') {
    return (
      <ArrowRight
        aria-hidden="true"
        className={cn('h-4 w-4 transition-transform', open && 'rotate-90')}
      />
    );
  }
  return (
    <ChevronDown
      aria-hidden="true"
      className={cn('h-4 w-4 transition-transform', open && 'rotate-180')}
    />
  );
}

function AccordionPublic({
  items,
  allowMultipleOpen,
  expandIcon,
  defaultOpenIndex,
  layout,
}: AccordionGroupBlockProps) {
  const resolvedItems = normalizeItems(items);
  // Panel ids must be unique per block: an FAQ section and a standalone
  // accordion on the same page would otherwise both own `accordion-panel-0`.
  const panelIdPrefix = useId().replace(/:/g, '');
  const [openIndexes, setOpenIndexes] = useState<number[]>(
    defaultOpenIndex >= 0 && defaultOpenIndex < resolvedItems.length ? [defaultOpenIndex] : []
  );
  const visibleOpenIndexes = openIndexes.filter((index) => index < resolvedItems.length);

  const toggle = (index: number) => {
    setOpenIndexes((current) => {
      if (!allowMultipleOpen) {
        return current.includes(index) ? [] : [index];
      }
      return current.includes(index)
        ? current.filter((entry) => entry !== index)
        : [...current, index];
    });
  };

  return (
    <BlockLayout layout={layout}>
      <div className="divide-y divide-slate-200 border-y border-slate-200">
        {resolvedItems.map((item, index) => {
          const open = visibleOpenIndexes.includes(index);
          const panelId = `${panelIdPrefix}-panel-${String(index)}`;
          return (
            <div key={`accordion-${String(index)}-${item.label}`}>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => {
                  toggle(index);
                }}
                className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold text-slate-900"
              >
                <span>{item.label}</span>
                <AccordionIconMark icon={resolveIcon(expandIcon)} open={open} />
              </button>
              {open ? (
                <div id={panelId} className="pb-4 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </BlockLayout>
  );
}

function AccordionEditor({
  id,
  items,
  allowMultipleOpen,
  expandIcon,
  defaultOpenIndex,
  layout,
}: AccordionBlockComponentProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const updateProps = useBlockPropsUpdater(id);
  const { isToolbarOpen, closeToolbar } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);
  const resolvedItems = normalizeItems(items);
  const panelIdPrefix = useId().replace(/:/g, '');
  const [openIndexes, setOpenIndexes] = useState<number[]>(
    defaultOpenIndex >= 0 && defaultOpenIndex < resolvedItems.length ? [defaultOpenIndex] : []
  );
  const visibleOpenIndexes = openIndexes.filter((index) => index < resolvedItems.length);

  const toggle = (index: number) => {
    setOpenIndexes((current) => {
      if (!allowMultipleOpen) {
        return current.includes(index) ? [] : [index];
      }
      return current.includes(index)
        ? current.filter((entry) => entry !== index)
        : [...current, index];
    });
  };

  return (
    <>
      <div ref={rootRef}>
        <BlockLayout layout={layout}>
          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {resolvedItems.map((item, index) => {
              const open = visibleOpenIndexes.includes(index);
              const panelId = `${panelIdPrefix}-panel-${String(index)}`;
              return (
                <div key={`accordion-${String(index)}-${item.label}`}>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => {
                      toggle(index);
                    }}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold text-slate-900"
                  >
                    <span>{item.label}</span>
                    <AccordionIconMark icon={resolveIcon(expandIcon)} open={open} />
                  </button>
                  {open ? (
                    <div id={panelId} className="pb-4 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </BlockLayout>
      </div>

      <FloatingBlockToolbar
        anchorRef={rootRef}
        open={isToolbarOpen}
        onClose={closeToolbar}
        ariaLabel="Accordion settings"
        label="Accordion"
        componentId={id}
        onDuplicate={canDuplicate ? duplicateBlock : undefined}
        onDelete={canDelete ? deleteBlock : undefined}
      >
        <AccordionToolbar
          componentId={id}
          allowMultipleOpen={allowMultipleOpen}
          expandIcon={resolveIcon(expandIcon)}
          onChange={(patch) => {
            updateProps(patch);
          }}
        />
      </FloatingBlockToolbar>
    </>
  );
}

function AccordionToolbar({
  componentId,
  allowMultipleOpen,
  expandIcon,
  onChange,
}: {
  componentId: string;
  allowMultipleOpen: boolean;
  expandIcon: AccordionIcon;
  onChange: (patch: Record<string, unknown>) => void;
}) {
  const getPuck = useGetPuck();
  const isDataPanelActive = usePuckSelector(
    (state) => state.appState.ui.rightSideBarVisible && state.appState.ui.fieldTab === 'Content'
  );

  const openData = () => {
    const live = getPuck();
    const selector = live.getSelectorForId(componentId);
    if (!selector) return;
    live.dispatch({
      type: 'setUi',
      ui: {
        itemSelector: selector,
        rightSideBarVisible: true,
        fieldTab: 'Content',
      },
      recordHistory: false,
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={openData}
        className={cn(
          FLOATING_TOOLBAR_BUTTON_CLASS,
          isDataPanelActive && FLOATING_TOOLBAR_ACTIVE_CLASS
        )}
      >
        Data
      </button>
      <span aria-hidden="true" className="mx-1 h-5 w-px bg-neutral-700" />
      <label className="flex items-center gap-1.5 text-[11px] text-neutral-300">
        Open
        <select
          aria-label="Accordion open mode"
          value={allowMultipleOpen ? 'multiple' : 'single'}
          onChange={(event) => {
            onChange({ allowMultipleOpen: event.target.value === 'multiple' });
          }}
          className="h-8 rounded border border-neutral-700 bg-neutral-800 px-2 text-xs text-neutral-100"
        >
          <option value="single">Single</option>
          <option value="multiple">Multiple</option>
        </select>
      </label>
      <label className="flex items-center gap-1.5 text-[11px] text-neutral-300">
        Icon
        <select
          aria-label="Accordion icon"
          value={expandIcon}
          onChange={(event) => {
            onChange({ expandIcon: event.target.value });
          }}
          className="h-8 rounded border border-neutral-700 bg-neutral-800 px-2 text-xs text-neutral-100"
        >
          {ICON_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

export function AccordionBlock({ puck, ...props }: AccordionBlockComponentProps) {
  if (!puck.isEditing) {
    return <AccordionPublic {...props} />;
  }
  return <AccordionEditor puck={puck} {...props} />;
}
