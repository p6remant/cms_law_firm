import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  onClick,
}: {
  item: NavLinkItem;
  style: CSSProperties;
  hoverColor: string;
  onClick?: () => void;
}) {
  const hasColor = Boolean(style.color);
  return (
    <a
      href={item.href || '#'}
      target={item.target === '_blank' ? '_blank' : undefined}
      rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
      onClick={onClick}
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

function MobileMenuIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {open ? (
        <>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </>
      ) : (
        <>
          <line x1="4" x2="20" y1="6" y2="6" />
          <line x1="4" x2="20" y1="12" y2="12" />
          <line x1="4" x2="20" y1="18" y2="18" />
        </>
      )}
    </svg>
  );
}

function NavLinksNav({
  items,
  ariaLabel,
  resolved,
  typography,
  hoverColor,
  sizeClass,
  mobileMenu,
  mobileCtaLabel,
  mobileCtaHref,
  mobileLogoUrl,
  mobileLogoAlt,
  mobileLogoHref,
  mobileContacts,
  direction,
  visibilityClass,
}: {
  items: NavLinkItem[];
  ariaLabel?: string;
  resolved: { className: string; style: CSSProperties };
  typography: CSSProperties;
  hoverColor: string;
  sizeClass: string;
  mobileMenu?: boolean;
  mobileCtaLabel?: string;
  mobileCtaHref?: string;
  mobileLogoUrl?: string;
  mobileLogoAlt?: string;
  mobileLogoHref?: string;
  mobileContacts?: { label: string; value: string }[];
  direction: NavLinksBlockProps['direction'];
  visibilityClass?: string;
}) {
  const navRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const useMobileMenu = mobileMenu === true && direction !== 'column';
  const trimmedCtaLabel = typeof mobileCtaLabel === 'string' ? mobileCtaLabel.trim() : '';
  const resolvedCtaHref =
    typeof mobileCtaHref === 'string' && mobileCtaHref.trim().length > 0
      ? mobileCtaHref.trim()
      : '#contact';
  const trimmedLogoUrl = typeof mobileLogoUrl === 'string' ? mobileLogoUrl.trim() : '';
  const resolvedLogoAlt =
    typeof mobileLogoAlt === 'string' && mobileLogoAlt.trim().length > 0
      ? mobileLogoAlt.trim()
      : 'Logo';
  const resolvedLogoHref =
    typeof mobileLogoHref === 'string' && mobileLogoHref.trim().length > 0
      ? mobileLogoHref.trim()
      : '#home';
  const resolvedContacts = Array.isArray(mobileContacts)
    ? mobileContacts.filter((c) => c.value.trim().length > 0)
    : [];

  useEffect(() => {
    const doc =
      navRef.current?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
    if (doc?.body) {
      setPortalTarget(doc.body);
    }
  }, []);

  const drawerContent = useMobileMenu ? (
    <>
      <div
        aria-hidden="true"
        onClick={() => {
          setMenuOpen(false);
        }}
        className={cn(
          'fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ease-out lg:hidden',
          menuOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        )}
      />

      <div
        aria-hidden={!menuOpen}
        style={{
          transform: menuOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1), visibility 300ms ease-out',
        }}
        className={cn(
          'fixed inset-0 z-50 flex h-dvh w-screen flex-col bg-white p-6 shadow-2xl lg:hidden',
          menuOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
        )}
      >
        <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
          <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Menu
          </span>
          <button
            type="button"
            aria-label="Close navigation menu"
            tabIndex={menuOpen ? 0 : -1}
            onClick={() => {
              setMenuOpen(false);
            }}
            className="inline-flex h-10 w-10 shrink-0 aspect-square items-center justify-center rounded-md border border-slate-200 p-0 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <MobileMenuIcon open />
          </button>
        </div>

        <ul className={cn('flex flex-col items-start gap-4', sizeClass)}>
          {items.map((item, index) => (
            <li key={`${item.label}-mobile-${String(index)}`} className="w-full">
              <NavLinkAnchor
                item={item}
                style={typography}
                hoverColor={hoverColor}
                onClick={() => {
                  setMenuOpen(false);
                }}
              />
            </li>
          ))}
        </ul>

        {resolvedContacts.length > 0 && (
          <div className="mt-6 space-y-3 border-t border-slate-100 pt-5">
            {resolvedContacts.map((contact, idx) => (
              <div key={`${contact.label}-${String(idx)}`} className="text-sm">
                <div className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  {contact.label}
                </div>
                <div className="mt-0.5 text-slate-800">{contact.value}</div>
              </div>
            ))}
          </div>
        )}

        {trimmedCtaLabel && (
          <div className="mt-8 border-t border-slate-100 pt-6">
            <a
              href={resolvedCtaHref}
              tabIndex={menuOpen ? 0 : -1}
              onClick={() => {
                setMenuOpen(false);
              }}
              className="inline-flex w-full items-center justify-center rounded-md bg-emerald-900 px-4 py-3 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-emerald-800"
            >
              {trimmedCtaLabel}
            </a>
          </div>
        )}
      </div>
    </>
  ) : null;

  return (
    <nav
      ref={navRef}
      aria-label={resolveLabel(ariaLabel)}
      className={cn('w-full', visibilityClass)}
    >
      <ul
        className={cn(resolved.className, useMobileMenu && 'hidden lg:flex')}
        style={resolved.style}
      >
        {items.map((item, index) => (
          <li key={`${item.label}-${String(index)}`}>
            <NavLinkAnchor item={item} style={typography} hoverColor={hoverColor} />
          </li>
        ))}
      </ul>

      {useMobileMenu && (
        <div className="flex w-full items-center justify-between gap-3 lg:hidden">
          {trimmedLogoUrl ? (
            <a href={resolvedLogoHref} className="inline-flex shrink-0 items-center">
              <img
                src={trimmedLogoUrl}
                alt={resolvedLogoAlt}
                className="h-10 w-auto max-w-[160px] object-contain"
              />
            </a>
          ) : null}
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => {
              setMenuOpen((prev) => !prev);
            }}
            className="ml-auto inline-flex h-10 w-10 shrink-0 aspect-square items-center justify-center rounded-md border border-slate-200 bg-white/90 p-0 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <MobileMenuIcon open={menuOpen} />
          </button>

          {portalTarget ? createPortal(drawerContent, portalTarget) : drawerContent}
        </div>
      )}
    </nav>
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
      <NavLinksNav
        items={items}
        ariaLabel={props.ariaLabel}
        resolved={resolved}
        typography={typography}
        hoverColor={hoverColor}
        sizeClass={SIZE_CLASS[props.size]}
        mobileMenu={props.mobileMenu}
        mobileCtaLabel={props.mobileCtaLabel}
        mobileCtaHref={props.mobileCtaHref}
        mobileLogoUrl={props.mobileLogoUrl}
        mobileLogoAlt={props.mobileLogoAlt}
        mobileLogoHref={props.mobileLogoHref}
        mobileContacts={props.mobileContacts}
        direction={props.direction}
        visibilityClass={visibilityClass}
      />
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
  mobileMenu,
  mobileCtaLabel,
  mobileCtaHref,
  mobileLogoUrl,
  mobileLogoAlt,
  mobileLogoHref,
  mobileContacts,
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
          <NavLinksNav
            items={resolvedItems}
            ariaLabel={ariaLabel}
            resolved={resolved}
            typography={typography}
            hoverColor={resolvedHoverColor}
            sizeClass={SIZE_CLASS[size]}
            mobileMenu={mobileMenu}
            mobileCtaLabel={mobileCtaLabel}
            mobileCtaHref={mobileCtaHref}
            mobileLogoUrl={mobileLogoUrl}
            mobileLogoAlt={mobileLogoAlt}
            mobileLogoHref={mobileLogoHref}
            mobileContacts={mobileContacts}
            direction={direction}
          />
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
