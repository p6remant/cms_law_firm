import { type CSSProperties, useRef, useState } from 'react';
import { type PuckContext, createUsePuck, useGetPuck } from '@puckeditor/core';

const usePuckSelector = createUsePuck();
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { ColorSwatchPopover } from '@/features/editor/components/ColorSwatchPopover';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FloatingBlockToolbar,
} from '@/features/editor/components/FloatingBlockToolbar';
import { SURFACE_SWATCHES } from '@/features/editor/config/color-swatches';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type { NavLinkItem, NavLinksBlockProps } from '@/features/editor/types';
import { cn } from '@/lib/utils';
import {
  resolveFlexResponsiveProps,
  resolveResponsiveVisibilityClass,
} from '@/features/editor/utils/responsive-utils';
import { resolveTypographyStyle } from '@/features/editor/utils/style-utils';

type NavLinksBlockComponentProps = NavLinksBlockProps & {
  id: string;
  puck: PuckContext;
};

const SIZE_CLASS: Record<NavLinksBlockProps['size'], string> = {
  sm: 'text-xs',
  base: 'text-sm',
  lg: 'text-base',
};

const ROW_ALIGN_CLASS: Record<NavLinksBlockProps['align'], string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
};

const COL_ALIGN_CLASS: Record<NavLinksBlockProps['align'], string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
};

function resolveItems(value: unknown): NavLinkItem[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is NavLinkItem =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as NavLinkItem).label === 'string' &&
      typeof (item as NavLinkItem).href === 'string'
  );
}

function resolveGap(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 24;
  return Math.min(64, Math.max(0, Math.round(value)));
}

function linksClass(
  props: NavLinksBlockProps,
  gap: number
): { className: string; style: CSSProperties } {
  const isColumn = props.direction === 'column';
  const responsiveFlex = resolveFlexResponsiveProps(
    props.direction,
    gap,
    props.align,
    props.responsive
  );
  return {
    className: cn(
      'flex w-full min-w-0',
      isColumn ? 'flex-col' : 'flex-row items-center',
      props.wrap && !isColumn && 'flex-wrap',
      isColumn ? COL_ALIGN_CLASS[props.align] : ROW_ALIGN_CLASS[props.align],
      SIZE_CLASS[props.size],
      responsiveFlex.className
    ),
    style: { gap: `${String(gap)}px`, ...responsiveFlex.style },
  };
}

function resolveLabel(value: unknown): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : 'Navigation';
}

function resolveLinkColor(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** One nav link, styled either with the theme slate or the chosen typography. */
function NavLinkAnchor({
  item,
  style,
  hoverColor,
}: {
  item: NavLinkItem;
  style: CSSProperties;
  hoverColor: string;
}) {
  const hasColor = Boolean(style.color);
  return (
    <a
      href={item.href || '#'}
      target={item.target === '_blank' ? '_blank' : undefined}
      rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
      style={hoverColor ? ({ ...style, '--cms-nav-hover': hoverColor } as CSSProperties) : style}
      className={cn(
        'font-medium transition-colors',
        !hasColor && !hoverColor && 'text-slate-600 hover:text-slate-900',
        hoverColor ? 'hover:text-(--cms-nav-hover)' : hasColor && 'hover:opacity-75'
      )}
    >
      {item.label}
    </a>
  );
}

function NavLinksPublic(props: NavLinksBlockProps) {
  const items = resolveItems(props.items);
  const gap = resolveGap(props.gap);
  const resolved = linksClass(props, gap);
  const typography = resolveTypographyStyle({
    fontFamily: props.fontFamily,
    fontSizePx: props.fontSizePx,
    fontWeight: props.fontWeight,
    color: props.color,
    letterSpacingPx: props.letterSpacingPx,
    lineHeight: props.lineHeight,
  });
  const hoverColor = resolveLinkColor(props.hoverColor);
  const visibilityClass = resolveResponsiveVisibilityClass(props.responsive, false);

  return (
    <BlockLayout layout={props.layout}>
      <nav aria-label={resolveLabel(props.ariaLabel)} className={cn('w-full', visibilityClass)}>
        <ul className={resolved.className} style={resolved.style}>
          {items.map((item, index) => (
            <li key={`${item.label}-${String(index)}`}>
              <NavLinkAnchor item={item} style={typography} hoverColor={hoverColor} />
            </li>
          ))}
        </ul>
      </nav>
    </BlockLayout>
  );
}

function NavLinksEditor({
  id,
  items,
  direction,
  gap,
  align,
  wrap,
  size,
  ariaLabel,
  color,
  hoverColor,
  fontFamily,
  fontSizePx,
  fontWeight,
  letterSpacingPx,
  lineHeight,
  layout,
  responsive,
}: NavLinksBlockComponentProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const getPuck = useGetPuck();
  const updateProps = useBlockPropsUpdater(id);
  const isDataPanelActive = usePuckSelector(
    (state) => state.appState.ui.rightSideBarVisible && state.appState.ui.fieldTab === 'Content'
  );
  const { isToolbarOpen, closeToolbar } = useSelectedBlockToolbar(id);
  const [colorOpen, setColorOpen] = useState(false);
  const resolvedItems = resolveItems(items);
  const resolvedGap = resolveGap(gap);
  const resolvedColor = resolveLinkColor(color);
  const resolvedHoverColor = resolveLinkColor(hoverColor);
  const typography = resolveTypographyStyle({
    fontFamily,
    fontSizePx,
    fontWeight,
    color,
    letterSpacingPx,
    lineHeight,
  });
  const resolved = linksClass(
    { items, direction, gap, align, wrap, size, color, layout, responsive },
    resolvedGap
  );

  const openData = () => {
    const live = getPuck();
    const selector = live.getSelectorForId(id);
    if (!selector) return;
    live.dispatch({
      type: 'setUi',
      ui: { itemSelector: selector, rightSideBarVisible: true, fieldTab: 'Content' },
      recordHistory: false,
    });
  };

  return (
    <>
      <div ref={rootRef}>
        <BlockLayout layout={layout}>
          <nav aria-label={resolveLabel(ariaLabel)} className="w-full">
            <ul className={resolved.className} style={resolved.style}>
              {resolvedItems.map((item, index) => (
                <li key={`${item.label}-${String(index)}`}>
                  <NavLinkAnchor item={item} style={typography} hoverColor={resolvedHoverColor} />
                </li>
              ))}
            </ul>
          </nav>
        </BlockLayout>
      </div>

      <FloatingBlockToolbar
        anchorRef={rootRef}
        open={isToolbarOpen}
        onClose={() => {
          setColorOpen(false);
          closeToolbar();
        }}
        ariaLabel="Nav links settings"
        label="Nav Links"
        componentId={id}
      >
        <button
          type="button"
          onClick={openData}
          className={cn(
            FLOATING_TOOLBAR_BUTTON_CLASS,
            isDataPanelActive && FLOATING_TOOLBAR_ACTIVE_CLASS
          )}
        >
          Links
        </button>
        <ColorSwatchPopover
          label="Color"
          value={resolvedColor}
          swatches={SURFACE_SWATCHES}
          allowNone
          noneLabel="Theme"
          isOpen={colorOpen}
          onToggle={() => {
            setColorOpen((current) => !current);
          }}
          onChange={(next) => {
            updateProps({ color: next });
          }}
        />
        <label className="flex items-center gap-1.5 text-[11px] text-neutral-300">
          Gap
          <input
            type="number"
            min={0}
            max={64}
            value={resolvedGap}
            onChange={(event) => {
              const next = Number(event.target.value);
              updateProps({ gap: Number.isFinite(next) ? Math.min(64, Math.max(0, next)) : 0 });
            }}
            className="h-8 w-14 rounded border border-neutral-700 bg-neutral-800 px-2 text-xs text-neutral-100"
          />
        </label>
        <select
          aria-label="Nav links alignment"
          value={align}
          onChange={(event) => {
            updateProps({ align: event.target.value });
          }}
          className="h-8 rounded border border-neutral-700 bg-neutral-800 px-2 text-xs text-neutral-100"
        >
          <option value="start">Left</option>
          <option value="center">Center</option>
          <option value="end">Right</option>
        </select>
        <button
          type="button"
          aria-label="Toggle horizontal or vertical links"
          onClick={() => {
            updateProps({ direction: direction === 'row' ? 'column' : 'row' });
          }}
          className="inline-flex h-8 items-center rounded px-2 text-xs font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white"
        >
          {direction === 'row' ? 'Horizontal' : 'Vertical'}
        </button>
      </FloatingBlockToolbar>
    </>
  );
}

export function NavLinksBlock({ puck, ...props }: NavLinksBlockComponentProps) {
  if (!puck.isEditing) {
    return <NavLinksPublic {...props} />;
  }
  return <NavLinksEditor puck={puck} {...props} />;
}
