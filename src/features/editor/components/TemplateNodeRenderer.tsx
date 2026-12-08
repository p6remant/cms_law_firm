import {
  createElement,
  isValidElement,
  memo,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { ChevronLeft, ChevronRight, MapPin, Menu, Play, X } from 'lucide-react';
import { Contact1 } from '@/features/editor/components/contact';
import { Footer2 } from '@/features/editor/components/footer';
import type { Contact1Props, Footer2Props } from '@/features/editor/types';
import { getSocialIcon } from '@/features/editor/utils/footer-utils';
import {
  executeFormButtonAction,
  type FormActionFeedbackStatus,
} from '@/features/editor/utils/form-submission';
import { validateEmail } from '@/features/editor/utils/form-utils';
import { resolveMapEmbedUrl } from '@/features/editor/utils/map-location';

type JsonRecord = Record<string, unknown>;

type SafeTag =
  | 'article'
  | 'aside'
  | 'blockquote'
  | 'dd'
  | 'dl'
  | 'div'
  | 'dt'
  | 'footer'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'header'
  | 'li'
  | 'main'
  | 'nav'
  | 'ol'
  | 'p'
  | 'section'
  | 'span'
  | 'ul';

const safeTags: Record<string, SafeTag> = {
  article: 'article',
  aside: 'aside',
  blockquote: 'blockquote',
  dd: 'dd',
  dl: 'dl',
  div: 'div',
  dt: 'dt',
  footer: 'footer',
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  h4: 'h4',
  header: 'header',
  li: 'li',
  main: 'main',
  nav: 'nav',
  ol: 'ol',
  p: 'p',
  section: 'section',
  span: 'span',
  ul: 'ul',
};

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPuckInlineElement(
  value: unknown
): value is ReactElement<{ value?: unknown; propPath?: unknown; componentId?: unknown }> {
  return (
    isValidElement<Record<string, unknown>>(value) &&
    'propPath' in value.props &&
    'componentId' in value.props
  );
}

function isTextPropDefined(value: unknown): boolean {
  if (typeof value === 'string') {
    return true;
  }
  if (isPuckInlineElement(value)) {
    return typeof value.props.value === 'string';
  }
  return value !== undefined && value !== null;
}

function getString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') {
    return value;
  }
  if (isValidElement<{ value?: unknown }>(value) && typeof value.props.value === 'string') {
    return value.props.value;
  }
  return fallback;
}

function getRenderableContent(value: unknown, fallback: ReactNode = ''): ReactNode {
  if (typeof value === 'string') {
    return value;
  }
  if (isPuckInlineElement(value)) {
    return typeof value.props.value === 'string' ? value : fallback;
  }
  if (isValidElement(value)) {
    return value;
  }
  return fallback;
}

function hasRenderableContent(value: unknown): boolean {
  if (typeof value === 'string') {
    return value.length > 0;
  }
  if (isPuckInlineElement(value)) {
    return typeof value.props.value === 'string' && value.props.value.length > 0;
  }
  if (isValidElement(value)) {
    return true;
  }
  return false;
}

function getRecords(value: unknown): JsonRecord[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

const EMPTY_CLASSES: Record<string, string> = {};

function getClasses(props: JsonRecord): Record<string, string> {
  if (!isRecord(props.styles)) {
    return EMPTY_CLASSES;
  }
  const classes = props.styles.classes;
  if (!isRecord(classes)) {
    return EMPTY_CLASSES;
  }
  return Object.fromEntries(
    Object.entries(classes).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string'
    )
  );
}

function toStyle(value: unknown): CSSProperties | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const entries = Object.entries(value).filter(
    (entry): entry is [string, string | number] =>
      typeof entry[1] === 'string' || typeof entry[1] === 'number'
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

function getNodeStyle(props: JsonRecord): CSSProperties | undefined {
  const varsStyle = isRecord(props.styles) ? toStyle(props.styles.vars) : undefined;
  const inlineStyle = toStyle(props.style);
  if (!varsStyle && !inlineStyle) {
    return undefined;
  }
  if (varsStyle && !inlineStyle) {
    return varsStyle;
  }
  if (!varsStyle && inlineStyle) {
    return inlineStyle;
  }
  return { ...varsStyle, ...inlineStyle };
}

function getSafeTag(value: unknown, fallback: SafeTag): SafeTag {
  const tag = getString(value, fallback);
  return safeTags[tag] ?? fallback;
}

function getPositionedAttr(className: string): 'absolute' | 'sticky' | 'fixed' | undefined {
  if (
    !className ||
    (!className.includes('absolute') &&
      !className.includes('sticky') &&
      !className.includes('fixed'))
  ) {
    return undefined;
  }
  const tokens = className.split(/\s+/);
  if (tokens.includes('absolute')) {
    return 'absolute';
  }
  if (tokens.includes('sticky')) {
    return 'sticky';
  }
  if (tokens.includes('fixed')) {
    return 'fixed';
  }
  return undefined;
}

function getPuckMeta(props: JsonRecord): {
  isEditing: boolean;
  puckContext: Partial<PuckContext> | undefined;
  attachDragElement: ((element: Element | null) => void) | undefined;
} {
  const puck = isRecord(props.puck) ? (props.puck as Partial<PuckContext>) : undefined;
  const isEditing = puck?.isEditing === true;
  const attachDragElement = typeof puck?.dragRef === 'function' ? puck.dragRef : undefined;
  return { isEditing, puckContext: puck, attachDragElement };
}

type TemplateDataAttributes = {
  'data-template-node'?: string;
  'data-template-slot'?: string;
  'data-template-positioned'?: 'absolute' | 'sticky' | 'fixed';
};

function invokeSlot(
  slot: SlotComponent,
  slotProps: Record<string, unknown> & TemplateDataAttributes
): ReactNode {
  return (slot as (props: Record<string, unknown>) => ReactNode)(slotProps);
}

function getArrowSymbol(arrow: string): string {
  if (!arrow || arrow === 'none') {
    return '';
  }
  if (arrow === 'right') {
    return '→';
  }
  if (arrow === 'up-right') {
    return '↗';
  }
  return arrow;
}

function getNodeContent(value: unknown, preview: boolean) {
  return getRecords(value).map((child, index) => (
    <TemplateNodeView
      key={getString(child.id, `${getString(child.type, 'node')}-${String(index)}`)}
      node={child}
      preview={preview}
    />
  ));
}

function OverlayPortalButton({
  portalEnabled,
  children,
  ...buttonProps
}: ButtonHTMLAttributes<HTMLButtonElement> & { portalEnabled: boolean }) {
  const ref = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!portalEnabled || !ref.current) {
      return;
    }
    let cleanup: (() => void) | undefined;
    let isCancelled = false;

    void import('@puckeditor/core').then(({ registerOverlayPortal }) => {
      if (!isCancelled && ref.current) {
        cleanup = registerOverlayPortal(ref.current);
      }
    });

    return () => {
      isCancelled = true;
      cleanup?.();
    };
  }, [portalEnabled]);

  return (
    <button ref={ref} {...buttonProps}>
      {children}
    </button>
  );
}

function ScalesEmblemIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className || 'h-5 w-5'}
      aria-hidden="true"
    >
      <path d="M12 3v17" />
      <path d="M8 20h8" />
      <path d="M5 7h14" />
      <path d="M5 7l-2.5 5.5a2.5 2.5 0 0 0 5 0L5 7Z" />
      <path d="M19 7l-2.5 5.5a2.5 2.5 0 0 0 5 0L19 7Z" />
    </svg>
  );
}

function TemplateContainer({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const tag = getSafeTag(props.as, 'div');
  const className = getString(props.className);
  const id = getString(props.anchorId);
  const ariaLabel = getString(props.ariaLabel);
  const ariaLabelledBy = getString(props.ariaLabelledBy);
  const ariaHidden = typeof props.ariaHidden === 'boolean' ? props.ariaHidden : undefined;
  const { isEditing, attachDragElement } = getPuckMeta(props);
  const positioned = getPositionedAttr(className);
  const baseStyle = getNodeStyle(props);
  const containerStyle =
    !isEditing && !preview && tag === 'section' && !positioned
      ? {
          ...baseStyle,
          contentVisibility: 'auto' as const,
          containIntrinsicSize: 'auto 520px',
        }
      : baseStyle;

  if (!preview && typeof props.content === 'function') {
    return (
      <>
        {invokeSlot(props.content as SlotComponent, {
          as: tag,
          ref: attachDragElement,
          minEmptyHeight: 0,
          id: id || undefined,
          className: className || undefined,
          style: containerStyle,
          'aria-label': ariaLabel || undefined,
          'aria-labelledby': ariaLabelledBy || undefined,
          'aria-hidden': ariaHidden,
          'data-template-node': '',
          'data-template-slot': '',
          'data-template-positioned': positioned,
        })}
      </>
    );
  }

  return createElement(
    tag,
    {
      ref: attachDragElement,
      id: id || undefined,
      className: className || undefined,
      style: containerStyle,
      'aria-label': ariaLabel || undefined,
      'aria-labelledby': ariaLabelledBy || undefined,
      'aria-hidden': ariaHidden,
      'data-template-node': '',
      'data-template-positioned': positioned,
    },
    getNodeContent(props.content, preview)
  );
}

function TemplateText({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const tag = getSafeTag(props.tag, 'p');
  const className = getString(props.className);
  const anchorId = getString(props.anchorId);
  const ariaHidden = typeof props.ariaHidden === 'boolean' ? props.ariaHidden : undefined;
  const { attachDragElement } = getPuckMeta(props);
  const positioned = getPositionedAttr(className);
  const hasTextProp = isTextPropDefined(props.text);

  if (!preview && !hasTextProp && typeof props.content === 'function') {
    return (
      <>
        {invokeSlot(props.content as SlotComponent, {
          as: tag,
          ref: attachDragElement,
          minEmptyHeight: 0,
          id: anchorId || undefined,
          className: className || undefined,
          style: getNodeStyle(props),
          'aria-hidden': ariaHidden,
          'data-template-node': '',
          'data-template-slot': '',
          'data-template-positioned': positioned,
        })}
      </>
    );
  }

  const content =
    !hasTextProp && Array.isArray(props.content)
      ? getNodeContent(props.content, preview)
      : getRenderableContent(props.text);

  return createElement(
    tag,
    {
      ref: attachDragElement,
      id: anchorId || undefined,
      className: className || undefined,
      style: getNodeStyle(props),
      'aria-hidden': ariaHidden,
      'data-template-node': '',
      'data-template-positioned': positioned,
    },
    content
  );
}

function TemplateLink({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const href = getString(props.href, '#');
  const className = getString(props.className);
  const ariaLabel = getString(props.ariaLabel);
  const arrowSymbol = getArrowSymbol(getString(props.arrow));
  const isExternal = props.external === true || getString(props.target) === '_blank';
  const target = isExternal ? '_blank' : getString(props.target) || undefined;
  const rel = isExternal ? 'noopener noreferrer' : undefined;
  const { isEditing, attachDragElement } = getPuckMeta(props);
  const positioned = getPositionedAttr(className);
  const hasTextProp = isTextPropDefined(props.text);

  const handleClick = isEditing
    ? (e: MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
      }
    : undefined;

  if (!preview && !hasTextProp && typeof props.content === 'function') {
    return (
      <>
        {invokeSlot(props.content as SlotComponent, {
          as: 'a',
          ref: attachDragElement,
          minEmptyHeight: 0,
          href,
          target,
          rel,
          onClick: handleClick,
          className: className || undefined,
          style: getNodeStyle(props),
          'aria-label': ariaLabel || undefined,
          'data-template-node': '',
          'data-template-slot': '',
          'data-template-positioned': positioned,
        })}
      </>
    );
  }

  return (
    <a
      ref={attachDragElement}
      href={href}
      target={target}
      rel={rel}
      onClick={handleClick}
      className={className || undefined}
      style={getNodeStyle(props)}
      aria-label={ariaLabel || undefined}
      data-template-node=""
      data-template-positioned={positioned}
    >
      {!hasTextProp && Array.isArray(props.content)
        ? getNodeContent(props.content, preview)
        : getRenderableContent(props.text)}
      {arrowSymbol && (
        <span className={getString(props.arrowClassName) || undefined} aria-hidden="true">
          {arrowSymbol}
        </span>
      )}
    </a>
  );
}

function TemplateImage({ props }: { props: JsonRecord }) {
  const fill = props.fill === true;
  const wrapperClassName = getString(props.wrapperClassName);
  const imageClassName = getString(props.imageClassName);
  const overlayClassName = getString(props.overlayClassName);
  const { attachDragElement } = getPuckMeta(props);
  const positioned = getPositionedAttr(wrapperClassName);

  const combinedImageClassName = [imageClassName, fill ? 'absolute inset-0 h-full w-full' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={attachDragElement}
      className={wrapperClassName || undefined}
      style={getNodeStyle(props)}
      data-template-node=""
      data-template-positioned={positioned}
    >
      <img
        src={getString(props.src)}
        alt={getString(props.alt)}
        sizes={getString(props.sizes) || undefined}
        className={combinedImageClassName || undefined}
        loading={props.priority === true ? 'eager' : 'lazy'}
        decoding="async"
      />
      {overlayClassName && (
        <span aria-hidden="true" className={overlayClassName} style={toStyle(props.overlayStyle)} />
      )}
    </div>
  );
}

function TemplateHeader({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const classes = getClasses(props);
  const links = getRecords(props.links);
  const brandHref = getString(props.brandHref, '#');
  const brandLogo = getString(props.brandLogo);
  const hasEmblem = Boolean(classes.emblem);
  const { isEditing, attachDragElement } = getPuckMeta(props);
  const positioned = getPositionedAttr(classes.header ?? '');
  const [activeHref, setActiveHref] = useState<string>('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const rawTrackedSectionIds = props.trackedSectionIds;

  useEffect(() => {
    const trackedSectionIds = Array.isArray(rawTrackedSectionIds)
      ? rawTrackedSectionIds.filter((item): item is string => typeof item === 'string')
      : [];

    if (preview || isEditing || trackedSectionIds.length === 0 || typeof window === 'undefined') {
      return;
    }

    const updateActiveSection = () => {
      const offset = 120;
      let current = '';
      for (const sectionId of trackedSectionIds) {
        const el = document.getElementById(sectionId);
        if (el && el.getBoundingClientRect().top <= offset) {
          current = `#${sectionId}`;
        }
      }
      setActiveHref(current);
    };

    updateActiveSection();
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateActiveSection);
    };
  }, [isEditing, preview, rawTrackedSectionIds]);

  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (isEditing) {
      e.preventDefault();
      return;
    }
    setActiveHref(href);
    setMobileOpen(false);
  };

  return (
    <header
      ref={attachDragElement}
      className={
        classes.header ||
        'sticky top-0 z-40 w-full bg-surface/95 backdrop-blur-xs border-b border-line/80 transition-colors'
      }
      style={getNodeStyle(props)}
      data-template-node=""
      data-template-positioned={positioned}
    >
      <div className={classes.container || 'mx-auto max-w-7xl px-6 sm:px-8 lg:px-12'}>
        <div className={classes.bar || 'flex h-20 items-center justify-between gap-6'}>
          <a
            href={brandHref}
            onClick={(e) => {
              handleLinkClick(e, brandHref);
            }}
            className={classes.brandLink || 'group flex items-center gap-3'}
            aria-label={getString(props.brandAriaLabel) || undefined}
          >
            {brandLogo && !hasEmblem ? (
              <img
                src={brandLogo}
                alt={getString(props.brandAriaLabel) || getString(props.brandTitle) || 'Logo'}
                className={classes.brandLogo || 'mr-2.5 h-10 w-auto object-contain'}
                decoding="async"
              />
            ) : (
              <span
                className={
                  classes.emblem ||
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-accent/35 bg-paper text-accent'
                }
                aria-hidden="true"
              >
                <ScalesEmblemIcon className={classes.emblemIcon} />
              </span>
            )}
            <span className={classes.brandTextCol || 'flex flex-col'}>
              <span
                className={
                  classes.brandTitle || 'font-sans text-base font-bold leading-none text-ink'
                }
              >
                {getRenderableContent(props.brandTitle)}
              </span>
              {hasRenderableContent(props.brandSubtitle) && (
                <span
                  className={
                    classes.brandSubtitle ||
                    'mt-1 text-[9.5px] font-medium uppercase tracking-[0.18em] text-muted'
                  }
                >
                  {getRenderableContent(props.brandSubtitle)}
                </span>
              )}
              {hasRenderableContent(props.brandSecondarySubtitle) && (
                <span className={classes.brandSecondarySubtitle}>
                  {getRenderableContent(props.brandSecondarySubtitle)}
                </span>
              )}
            </span>
          </a>

          <nav
            className={
              preview
                ? 'flex items-center gap-3 text-[9px] text-slate-600'
                : classes.desktopNav || 'hidden md:flex items-center gap-7'
            }
          >
            {links.map((link, index) => {
              const href = getString(link.href, '#');
              const isActive = !preview && activeHref === href;
              const linkClassName = preview
                ? classes.navLinkBase
                : [classes.navLinkBase, isActive ? classes.navLinkActive : classes.navLinkInactive]
                    .filter(Boolean)
                    .join(' ');
              return (
                <a
                  key={getString(link.id, `link-${String(index)}`)}
                  href={href}
                  onClick={(e) => {
                    handleLinkClick(e, href);
                  }}
                  className={linkClassName}
                >
                  {getRenderableContent(link.label)}
                </a>
              );
            })}
          </nav>

          {!preview && (
            <>
              <div className={classes.desktopActionWrapper || 'hidden md:flex items-center'}>
                <a
                  href={getString(props.ctaHref, '#')}
                  onClick={(e) => {
                    handleLinkClick(e, getString(props.ctaHref, '#'));
                  }}
                  className={
                    classes.desktopCtaButton ||
                    'inline-flex items-center justify-center rounded-[3px] bg-accent px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white'
                  }
                >
                  {getRenderableContent(props.ctaLabel)}
                </a>
              </div>

              {classes.mobileToggleBtn && (
                <OverlayPortalButton
                  portalEnabled={isEditing}
                  type="button"
                  aria-expanded={mobileOpen}
                  aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  onClick={() => {
                    setMobileOpen((prev) => !prev);
                  }}
                  className={classes.mobileToggleBtn}
                >
                  {hasEmblem ? (
                    mobileOpen ? (
                      'Close'
                    ) : (
                      'Menu'
                    )
                  ) : mobileOpen ? (
                    <X className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Menu className="h-4 w-4" aria-hidden="true" />
                  )}
                </OverlayPortalButton>
              )}
            </>
          )}
        </div>
      </div>

      {!preview && mobileOpen && classes.mobileDrawer && (
        <div className={classes.mobileDrawer}>
          <nav className={classes.mobileNavList}>
            {links.map((link, index) => {
              const href = getString(link.href, '#');
              return (
                <a
                  key={getString(link.id, `mobile-link-${String(index)}`)}
                  href={href}
                  onClick={(e) => {
                    handleLinkClick(e, href);
                  }}
                  className={classes.mobileNavLink}
                >
                  <span>{getRenderableContent(link.label)}</span>
                  {classes.mobileNavIndex && (
                    <span className={classes.mobileNavIndex}>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  )}
                </a>
              );
            })}
          </nav>
          <div
            className={
              classes.mobileDrawerFooter || 'mt-5 pt-4 border-t border-current/10 space-y-3'
            }
          >
            <div className={classes.mobileAddressBox || 'text-xs opacity-75 space-y-1'}>
              {hasRenderableContent(props.mobileFooterLine1) && (
                <p>{getRenderableContent(props.mobileFooterLine1)}</p>
              )}
              {hasRenderableContent(props.mobileFooterLine2) && (
                <p className={classes.mobileAddressSecondary}>
                  {getRenderableContent(props.mobileFooterLine2)}
                </p>
              )}
            </div>
            {hasRenderableContent(props.mobileCtaLabel || props.ctaLabel) && (
              <a
                href={getString(props.ctaHref, '#')}
                onClick={(e) => {
                  handleLinkClick(e, getString(props.ctaHref, '#'));
                }}
                className={classes.mobileCtaButton}
              >
                {getRenderableContent(props.mobileCtaLabel || props.ctaLabel)}
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function TemplateOrbital({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const classes = getClasses(props);
  const items = getRecords(props.items);
  const slots = getRecords(props.slots);
  const { isEditing, attachDragElement } = getPuckMeta(props);
  const rotateIntervalMs =
    typeof props.rotateIntervalMs === 'number' && props.rotateIntervalMs >= 1000
      ? props.rotateIntervalMs
      : 0;
  const initialStartIndex =
    typeof props.initialStartIndex === 'number' && props.initialStartIndex >= 0
      ? props.initialStartIndex
      : 0;

  const [startIndex, setStartIndex] = useState<number>(() => (isEditing ? 0 : initialStartIndex));

  useEffect(() => {
    if (preview || isEditing || rotateIntervalMs <= 0 || items.length <= 5) {
      return;
    }
    const timer = window.setInterval(() => {
      setStartIndex((prev) => (prev + 1) % items.length);
    }, rotateIntervalMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [isEditing, items.length, preview, rotateIntervalMs]);

  const handleLinkClick = isEditing
    ? (e: MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
      }
    : undefined;

  if (preview) {
    return (
      <div className={classes.wrapper || 'lg:col-span-6'}>
        <div className="relative mx-auto aspect-square w-full max-w-[490px]">
          <div className="absolute left-1/2 top-1/2 h-[78%] w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/20" />
          <div className="absolute left-1/2 top-1/2 h-[64%] w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-accent/30" />
          <div className="absolute left-1/2 top-1/2 h-[39%] w-[39%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10" />
          <span className="absolute left-1/2 top-1/2 z-10 flex h-[36%] w-[36%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-accent text-center text-surface shadow-md">
            <span className="text-[9px] font-medium uppercase tracking-[0.2em] text-surface/85">
              {getString(props.centerTopLabel)}
            </span>
            <span className="mt-1 whitespace-pre-line font-serif text-2xl italic leading-tight">
              {getString(props.centerMainLabel)}
            </span>
          </span>
          {slots.slice(0, 5).map((slot, index) => {
            const item = items[index];
            if (!item) {
              return null;
            }
            return (
              <div
                key={getString(item.id, `preview-slot-${String(index)}`)}
                className={['absolute z-20', getString(slot.positionClass)]
                  .filter(Boolean)
                  .join(' ')}
              >
                <div className="flex min-h-[84px] w-[172px] flex-col justify-center rounded-[10px] border border-line/60 bg-surface px-4 py-3 shadow-sm">
                  <span className="block font-sans text-[10px] font-semibold tracking-[0.16em] text-accent">
                    {getString(item.number)}
                  </span>
                  <span className="mt-1 block font-serif text-[16px] font-semibold italic leading-snug text-ink">
                    {getString(item.label)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const effectiveStartIndex = isEditing || items.length === 0 ? 0 : startIndex % items.length;

  return (
    <div
      ref={attachDragElement}
      className={classes.wrapper}
      style={getNodeStyle(props)}
      data-template-node=""
    >
      <div className={classes.orbitalContainer}>
        <div className={classes.outerRing} />
        <div className={classes.innerRing} />
        <div className={classes.haloRing} />
        <a
          href={getString(props.centerHref, '#')}
          onClick={handleLinkClick}
          className={classes.centerHub}
        >
          <span className={classes.centerHubTopLabel}>
            {getRenderableContent(props.centerTopLabel)}
          </span>
          <span
            className={[classes.centerHubMainLabel, 'whitespace-pre-line']
              .filter(Boolean)
              .join(' ')}
          >
            {getRenderableContent(props.centerMainLabel)}
          </span>
        </a>
        {slots.slice(0, 5).map((slot, slotIndex) => {
          if (items.length === 0) {
            return null;
          }
          const itemIndex =
            items.length > 5 ? (effectiveStartIndex + slotIndex) % items.length : slotIndex;
          const item = items[itemIndex];
          if (!item) {
            return null;
          }
          return (
            <div
              key={`orbital-slot-${String(slotIndex)}`}
              className={[classes.orbitalSlotBase, getString(slot.positionClass)]
                .filter(Boolean)
                .join(' ')}
            >
              <div
                className={classes.orbitalFloatWrapper}
                style={{
                  animationDelay: getString(slot.floatDelay) || undefined,
                  animationDuration: getString(slot.floatDuration) || undefined,
                }}
              >
                <a
                  href={getString(item.href, '#')}
                  onClick={handleLinkClick}
                  className={classes.orbitalCard}
                >
                  <span className={classes.orbitalCardNumber}>
                    {getRenderableContent(item.number)}
                  </span>
                  <span className={classes.orbitalCardTitle}>
                    {getRenderableContent(item.label)}
                  </span>
                </a>
              </div>
            </div>
          );
        })}
      </div>

      <div className={classes.mobileContainer}>
        <div className={classes.mobileHeaderBar}>
          <span>
            <span className={classes.mobileHeaderTopLabel}>
              {getRenderableContent(props.centerTopLabel)}
            </span>
            <span
              className={[classes.mobileHeaderTitle, 'whitespace-pre-line']
                .filter(Boolean)
                .join(' ')}
            >
              {getRenderableContent(props.centerMainLabel)}
            </span>
          </span>
          <a
            href={getString(props.centerHref, '#')}
            onClick={handleLinkClick}
            className={classes.mobileHeaderLink}
          >
            {getRenderableContent(props.mobileViewAllLabel)}
          </a>
        </div>
        <div className={classes.mobileCardsGrid}>
          {items.map((item, index) => (
            <a
              key={getString(item.id, `practice-${String(index)}`)}
              href={getString(item.href, '#')}
              onClick={handleLinkClick}
              className={classes.mobileCard}
            >
              <span className={classes.mobileCardNumber}>{getRenderableContent(item.number)}</span>
              <span className={classes.mobileCardTitle}>{getRenderableContent(item.label)}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

function TemplateAccordionList({ props }: { props: JsonRecord }) {
  const classes = getClasses(props);
  const items = getRecords(props.items);
  const { isEditing, attachDragElement } = getPuckMeta(props);
  const defaultExpandedId = getString(props.defaultExpandedId);
  const isPracticeDetailLayout = Boolean(classes.articleGrid || classes.toggleButton);

  const [expandedIds, setExpandedIds] = useState<string[]>(() =>
    defaultExpandedId ? [defaultExpandedId] : []
  );

  const toggleItem = (itemKey: string) => {
    setExpandedIds((prev) =>
      prev.includes(itemKey) ? prev.filter((id) => id !== itemKey) : [...prev, itemKey]
    );
  };

  const handleLinkClick = isEditing
    ? (e: MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
      }
    : undefined;

  if (!isPracticeDetailLayout) {
    return (
      <div
        ref={attachDragElement}
        className={classes.listWrapper || 'divide-y divide-white/15 border-b border-white/15'}
        style={getNodeStyle(props)}
        data-template-node=""
      >
        {items.map((item, index) => {
          const itemKey = getString(item.id, `item-${String(index)}`);
          const isExpanded = expandedIds.includes(itemKey);

          return (
            <article
              key={itemKey}
              id={getString(item.anchorId) || undefined}
              className={classes.article || 'py-4 sm:py-5'}
            >
              <OverlayPortalButton
                portalEnabled={isEditing}
                type="button"
                aria-expanded={isExpanded}
                onPointerDownCapture={() => {
                  if (isEditing && !isExpanded) {
                    setExpandedIds((prev) => (prev.includes(itemKey) ? prev : [...prev, itemKey]));
                  }
                }}
                onClick={() => {
                  toggleItem(itemKey);
                }}
                className="flex w-full cursor-pointer items-start gap-3 text-left"
              >
                <span
                  className="mt-0.5 inline-flex w-4 shrink-0 items-center justify-center font-sans text-base font-bold leading-none text-[#b1976b]"
                  aria-hidden="true"
                >
                  {isExpanded ? '−' : '+'}
                </span>
                <span
                  className={
                    classes.itemTitle ||
                    'text-[15px] sm:text-[17px] font-semibold font-sans text-white hover:text-[#b1976b] transition-colors'
                  }
                >
                  {getRenderableContent(item.title)}
                </span>
              </OverlayPortalButton>

              {isExpanded && (
                <p
                  className={
                    classes.itemDescription ||
                    'pl-6 sm:pl-7 pt-3 pb-2 text-sm sm:text-[14.5px] text-[#9e9e9e] leading-relaxed max-w-4xl'
                  }
                >
                  {getRenderableContent(item.description)}
                </p>
              )}
            </article>
          );
        })}
      </div>
    );
  }

  const expandLabel = getString(props.expandLabel, 'Read more on scope & counsel');
  const collapseLabel = getString(props.collapseLabel, 'Close statutory details');
  const inlineSidePrefix = getString(props.inlineSidePrefix, 'Lead:');

  return (
    <div
      ref={attachDragElement}
      className={classes.listWrapper}
      style={getNodeStyle(props)}
      data-template-node=""
    >
      {items.map((item, index) => {
        const itemKey = getString(item.id, `item-${String(index)}`);
        const isExpanded = expandedIds.includes(itemKey);
        const bullets = Array.isArray(item.bullets) ? item.bullets : [];

        return (
          <article
            key={itemKey}
            id={getString(item.anchorId) || undefined}
            className={classes.article}
          >
            <div className={classes.articleGrid}>
              <div className={classes.articleLeftCol}>
                <div className={classes.titleRow}>
                  <span className={classes.itemNumber}>{getRenderableContent(item.number)}</span>
                  <div>
                    <h3 className={classes.itemTitle}>{getRenderableContent(item.title)}</h3>
                    {hasRenderableContent(item.subtitle) && (
                      <p className={classes.itemSubtitle}>{getRenderableContent(item.subtitle)}</p>
                    )}
                  </div>
                </div>
                {(hasRenderableContent(item.metaLabel) || hasRenderableContent(item.metaText)) && (
                  <div className={classes.metaBox}>
                    {hasRenderableContent(item.metaLabel) && (
                      <p className={classes.metaLabel}>{getRenderableContent(item.metaLabel)}</p>
                    )}
                    {hasRenderableContent(item.metaText) && (
                      <p className={classes.metaText}>{getRenderableContent(item.metaText)}</p>
                    )}
                  </div>
                )}
              </div>

              <div className={classes.articleRightCol}>
                <p className={classes.itemDescription}>{getRenderableContent(item.description)}</p>
                {hasRenderableContent(item.secondaryDescription) && (
                  <p className={classes.itemSecondaryDescription}>
                    {getRenderableContent(item.secondaryDescription)}
                  </p>
                )}

                {isExpanded && (
                  <div className={classes.expandedPanel}>
                    <div className={classes.expandedGrid}>
                      <div className={classes.expandedLeftCol}>
                        {hasRenderableContent(item.detailHeading) && (
                          <h4 className={classes.detailHeading}>
                            {getRenderableContent(item.detailHeading)}
                          </h4>
                        )}
                        {bullets.length > 0 && (
                          <ul className={classes.bulletsList}>
                            {bullets.map((bullet, bulletIndex) => {
                              const bulletRecord = isRecord(bullet) ? bullet : null;
                              const bulletContent = bulletRecord
                                ? getRenderableContent(bulletRecord.text ?? bulletRecord.label)
                                : getRenderableContent(bullet);
                              return (
                                <li
                                  key={getString(bulletRecord?.id, `bullet-${String(bulletIndex)}`)}
                                  className={classes.bulletItem}
                                >
                                  <span className={classes.bulletMarker} aria-hidden="true">
                                    —
                                  </span>
                                  <span>{bulletContent}</span>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>

                      <div className={classes.expandedRightCol}>
                        <div>
                          {hasRenderableContent(item.sideMetaLabel) && (
                            <p className={classes.sideMetaLabel}>
                              {getRenderableContent(item.sideMetaLabel)}
                            </p>
                          )}
                          {hasRenderableContent(item.sideMetaValue) && (
                            <p className={classes.sideMetaValue}>
                              {getRenderableContent(item.sideMetaValue)}
                            </p>
                          )}
                        </div>
                        {hasRenderableContent(item.actionLabel) && (
                          <a
                            href={getString(item.actionHref, '#')}
                            onClick={handleLinkClick}
                            className={classes.actionLink}
                          >
                            <span>{getRenderableContent(item.actionLabel)}</span>
                            <span aria-hidden="true">→</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className={classes.controlsRow}>
                  <OverlayPortalButton
                    portalEnabled={isEditing}
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => {
                      toggleItem(itemKey);
                    }}
                    className={classes.toggleButton}
                  >
                    <span>{isExpanded ? collapseLabel : expandLabel}</span>
                    <span className={classes.toggleSymbol} aria-hidden="true">
                      {isExpanded ? '−' : '+'}
                    </span>
                  </OverlayPortalButton>

                  {hasRenderableContent(item.sideMetaValue) && (
                    <span className={classes.inlineSideNote}>
                      {inlineSidePrefix} {getRenderableContent(item.sideMetaValue)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function TemplateTabbedAccordion({ props }: { props: JsonRecord }) {
  const classes = getClasses(props);
  const categories = getRecords(props.categories);
  const items = getRecords(props.items);
  const { isEditing, attachDragElement } = getPuckMeta(props);

  const [selectedCategoryId, setSelectedCategoryId] = useState(() => getString(categories[0]?.id));

  const activeCategory =
    categories.find((category) => getString(category.id) === selectedCategoryId) ?? categories[0];
  const activeCategoryId = getString(activeCategory?.id);

  const visibleItems = items.filter((item) => getString(item.categoryId) === activeCategoryId);

  const getQuestionKey = (item: JsonRecord, index: number) =>
    getString(item.id, `${activeCategoryId}-question-${String(index)}`);

  const [openQuestionByCategory, setOpenQuestionByCategory] = useState<
    Record<string, string | null>
  >({});

  const firstQuestionKey = visibleItems[0] ? getQuestionKey(visibleItems[0], 0) : null;
  const openQuestionKey =
    activeCategoryId in openQuestionByCategory
      ? openQuestionByCategory[activeCategoryId]
      : firstQuestionKey;

  const selectCategory = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
  };

  const toggleQuestion = (questionKey: string) => {
    setOpenQuestionByCategory((prev) => ({
      ...prev,
      [activeCategoryId]: openQuestionKey === questionKey ? null : questionKey,
    }));
  };

  return (
    <div
      ref={attachDragElement}
      className={classes.mainGrid}
      style={getNodeStyle(props)}
      data-template-node=""
    >
      <aside className={classes.leftCol}>
        <h3 className={classes.filterHeading}>{getRenderableContent(props.filterHeading)}</h3>
        <div className={classes.tablist} role="tablist">
          {categories.map((category, index) => {
            const categoryId = getString(category.id, `category-${String(index)}`);
            const active = categoryId === activeCategoryId;
            return (
              <OverlayPortalButton
                key={categoryId}
                portalEnabled={isEditing}
                type="button"
                role="tab"
                aria-selected={active}
                onPointerDownCapture={() => {
                  if (!active) {
                    selectCategory(categoryId);
                  }
                }}
                onClick={() => {
                  selectCategory(categoryId);
                }}
                className={[
                  classes.tabButtonBase,
                  active ? classes.tabButtonActive : classes.tabButtonInactive,
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className={classes.tabLabel}>{getRenderableContent(category.label)}</span>
                <span
                  className={[
                    classes.tabIndexBase,
                    active ? classes.tabIndexActive : classes.tabIndexInactive,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
              </OverlayPortalButton>
            );
          })}
        </div>
        <div className={classes.scopeBox}>
          <h4 className={classes.scopeHeading}>{getRenderableContent(props.scopeHeading)}</h4>
          <p className={classes.scopeDescription}>
            {getRenderableContent(activeCategory?.description)}
          </p>
        </div>
      </aside>

      <div className={classes.rightCol}>
        <div className={classes.accordionList}>
          {visibleItems.map((item, index) => {
            const questionKey = getQuestionKey(item, index);
            const isOpen = openQuestionKey === questionKey;

            return (
              <div key={questionKey} className={classes.questionItem}>
                <OverlayPortalButton
                  portalEnabled={isEditing}
                  type="button"
                  aria-expanded={isOpen}
                  onPointerDownCapture={() => {
                    if (isEditing && !isOpen) {
                      setOpenQuestionByCategory((prev) => ({
                        ...prev,
                        [activeCategoryId]: questionKey,
                      }));
                    }
                  }}
                  onClick={() => {
                    toggleQuestion(questionKey);
                  }}
                  className={classes.questionTrigger}
                >
                  <span className={classes.questionTitleGroup}>
                    <span className={classes.questionNumber}>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className={classes.questionText}>{getRenderableContent(item.title)}</span>
                  </span>
                  <span className={classes.questionSymbol} aria-hidden="true">
                    {isOpen ? '−' : '+'}
                  </span>
                </OverlayPortalButton>

                {isOpen && (
                  <div className={classes.answerPanel}>
                    <p className={classes.answerText}>{getRenderableContent(item.body)}</p>
                    {(hasRenderableContent(item.metaLabel) ||
                      hasRenderableContent(item.metaValue)) && (
                      <div className={classes.referenceRow}>
                        <span className={classes.referenceLabel}>
                          {getRenderableContent(item.metaLabel)}
                        </span>
                        <span className={classes.referenceValue}>
                          {getRenderableContent(item.metaValue)}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {(hasRenderableContent(props.noticeStrongText) ||
          hasRenderableContent(props.noticeBodyText)) && (
          <p className={classes.noticeCallout}>
            {hasRenderableContent(props.noticeStrongText) && (
              <strong className={classes.noticeStrong}>
                {getRenderableContent(props.noticeStrongText)}
              </strong>
            )}{' '}
            <span className={classes.noticeText}>{getRenderableContent(props.noticeBodyText)}</span>
          </p>
        )}
      </div>
    </div>
  );
}

function resolveTemplateVideoSource(rawUrl: string): {
  kind: 'iframe' | 'video' | 'none';
  src: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { kind: 'none', src: '' };
  }

  if (
    /\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed) ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:video/')
  ) {
    return { kind: 'video', src: trimmed };
  }

  const ytWatchMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?.*v=|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i
  );
  if (ytWatchMatch?.[1]) {
    return {
      kind: 'iframe',
      src: `https://www.youtube-nocookie.com/embed/${ytWatchMatch[1]}?autoplay=1`,
    };
  }

  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch?.[1] && !trimmed.includes('player.vimeo.com')) {
    return {
      kind: 'iframe',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`,
    };
  }

  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
    return { kind: 'iframe', src: trimmed };
  }

  return { kind: 'none', src: '' };
}

function TemplateHeroSlider({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const classes = getClasses(props);
  const slides = getRecords(props.slides);
  const anchorId = getString(props.anchorId);
  const { isEditing, attachDragElement } = getPuckMeta(props);
  const autoplayDurationMs =
    typeof props.autoplayDurationMs === 'number' && props.autoplayDurationMs >= 1000
      ? props.autoplayDurationMs
      : 0;

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (preview || isEditing || autoplayDurationMs <= 0 || slides.length <= 1) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, autoplayDurationMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [autoplayDurationMs, isEditing, preview, slides.length]);

  const handleLinkClick = isEditing
    ? (e: MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
      }
    : undefined;

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const activeSlide = slides[safeIndex] ?? {
    title: 'Strategic Legal Excellence',
    subtitle: 'Premier corporate, commercial, and appellate counsel.',
    buttonText: 'CONTACT NOW',
    buttonHref: '#contact',
    image: '',
  };
  const slideImage = getString(activeSlide.image) || getString(activeSlide.bgImage);
  const slideSubtitle = activeSlide.subtitle ?? activeSlide.description;
  const slideButtonText = activeSlide.buttonText ?? activeSlide.ctaLabel;
  const slideButtonHref = getString(activeSlide.buttonHref, '#contact');

  return (
    <section
      ref={attachDragElement}
      id={anchorId || undefined}
      className={
        classes.section ||
        'relative w-full min-h-[580px] sm:min-h-[620px] lg:min-h-[680px] flex items-center bg-[#eae6e1] overflow-hidden select-none'
      }
      style={getNodeStyle(props)}
      data-template-node=""
    >
      {slideImage && (
        <img
          src={slideImage}
          alt={getString(activeSlide.title) || 'Hero slide'}
          className="absolute inset-0 z-0 h-full w-full object-cover transition-opacity duration-700"
          decoding="async"
        />
      )}
      <div
        aria-hidden="true"
        className={
          classes.overlay ||
          'absolute inset-0 z-10 bg-white/25 backdrop-blur-[0.5px] pointer-events-none'
        }
      />

      <div
        className={
          classes.contentContainer ||
          'relative z-20 max-w-[1200px] mx-auto w-full px-6 sm:px-12 lg:px-16 pt-16 pb-36 lg:pb-44'
        }
      >
        <div className={classes.accentBar || 'w-12 h-[3px] bg-[#1a1a1a] mb-6'} aria-hidden="true" />
        <h1
          className={
            classes.title ||
            'font-sans text-4xl sm:text-5xl lg:text-[62px] text-[#1a1a1a] font-bold leading-[1.15] mb-6 tracking-tight'
          }
        >
          {getRenderableContent(activeSlide.title)}
        </h1>
        {hasRenderableContent(slideSubtitle) && (
          <p
            className={
              classes.subtitle ||
              'font-sans text-sm sm:text-base text-[#1a1a1a]/80 leading-relaxed whitespace-pre-line mb-8 max-w-xl'
            }
          >
            {getRenderableContent(slideSubtitle)}
          </p>
        )}
        {hasRenderableContent(slideButtonText) && (
          <a
            href={slideButtonHref}
            onClick={handleLinkClick}
            className={
              classes.ctaButton ||
              'inline-flex items-center space-x-3 bg-[#b5966d] hover:bg-[#a3845b] text-white px-8 py-4 text-xs font-bold uppercase tracking-[0.2em] rounded-[2px] transition-all'
            }
          >
            <span>{getRenderableContent(slideButtonText)}</span>
            <span aria-hidden="true">→</span>
          </a>
        )}

        {!preview && slides.length > 1 && (
          <div className="mt-8 flex items-center gap-2.5">
            {slides.map((slide, idx) => {
              const isCurrent = idx === safeIndex;
              return (
                <OverlayPortalButton
                  key={getString(slide.id, `hero-slide-dot-${String(idx)}`)}
                  portalEnabled={isEditing}
                  type="button"
                  aria-label={`Go to slide ${String(idx + 1)}`}
                  aria-current={isCurrent ? 'true' : undefined}
                  onClick={() => {
                    setActiveIndex(idx);
                  }}
                  className={`h-2 cursor-pointer rounded-full transition-all ${
                    isCurrent ? 'w-8 bg-[#b5966d]' : 'w-2.5 bg-[#1a1a1a]/35 hover:bg-[#1a1a1a]/65'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>

      {!preview && slides.length > 1 && (
        <>
          <OverlayPortalButton
            portalEnabled={isEditing}
            type="button"
            aria-label="Previous slide"
            onClick={() => {
              setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
            }}
            className="absolute left-3 sm:left-6 top-1/2 z-30 -translate-y-1/2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] bg-white/80 text-[#1a1a1a] shadow-sm backdrop-blur-xs transition hover:bg-[#b5966d] hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </OverlayPortalButton>
          <OverlayPortalButton
            portalEnabled={isEditing}
            type="button"
            aria-label="Next slide"
            onClick={() => {
              setActiveIndex((prev) => (prev + 1) % slides.length);
            }}
            className="absolute right-3 sm:right-6 top-1/2 z-30 -translate-y-1/2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] bg-white/80 text-[#1a1a1a] shadow-sm backdrop-blur-xs transition hover:bg-[#b5966d] hover:text-white"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </OverlayPortalButton>
        </>
      )}
    </section>
  );
}

function TemplateVideoFeatureCard({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const posterSrc = getString(props.posterSrc);
  const posterAlt = getString(props.posterAlt, 'Video preview');
  const playIconSrc = getString(props.playIconSrc);
  const videoTitle = getString(props.videoTitle, 'Video presentation');
  const wrapperClassName = getString(
    props.wrapperClassName,
    'relative w-full aspect-[6/5] sm:min-h-[460px] lg:min-h-[500px] rounded-[4px] overflow-hidden shadow-xl group'
  );
  const { isEditing, attachDragElement } = getPuckMeta(props);
  const [isPlaying, setIsPlaying] = useState(false);

  const resolvedVideo = resolveTemplateVideoSource(getString(props.videoUrl));
  const hasCustomPlayIcon = Boolean(playIconSrc && playIconSrc !== posterSrc);

  return (
    <div
      ref={attachDragElement}
      className={[wrapperClassName, 'bg-[#161616]'].filter(Boolean).join(' ')}
      style={getNodeStyle(props)}
      data-template-node=""
    >
      {!preview && isPlaying && resolvedVideo.kind !== 'none' ? (
        <div className="absolute inset-0 z-20 bg-black">
          {resolvedVideo.kind === 'video' ? (
            <video
              src={resolvedVideo.src}
              controls
              autoPlay
              className="h-full w-full object-cover"
            />
          ) : (
            <iframe
              src={resolvedVideo.src}
              title={videoTitle}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          )}
          <OverlayPortalButton
            portalEnabled={isEditing}
            type="button"
            aria-label="Close video"
            onClick={() => {
              setIsPlaying(false);
            }}
            className="absolute right-3 top-3 z-30 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black/75 text-white transition hover:bg-[#b5966d]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </OverlayPortalButton>
        </div>
      ) : (
        <>
          {posterSrc && (
            <img
              src={posterSrc}
              alt={posterAlt}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              loading="lazy"
              decoding="async"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-black/25 transition-colors duration-300 group-hover:bg-black/40"
          />
          {resolvedVideo.kind !== 'none' && (
            <div className="absolute inset-0 z-10 flex items-center justify-center">
              <OverlayPortalButton
                portalEnabled={isEditing}
                type="button"
                aria-label={`Play ${videoTitle}`}
                onClick={() => {
                  if (!preview) {
                    setIsPlaying(true);
                  }
                }}
                className="flex h-16 w-16 sm:h-20 sm:w-20 cursor-pointer items-center justify-center rounded-full bg-white/95 text-[#1a1a1a] shadow-2xl ring-8 ring-white/20 transition-all duration-300 hover:scale-110 hover:bg-[#b5966d] hover:text-white"
              >
                {hasCustomPlayIcon ? (
                  <img
                    src={playIconSrc}
                    alt=""
                    aria-hidden="true"
                    className="h-8 w-8 object-contain"
                  />
                ) : (
                  <Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
                )}
              </OverlayPortalButton>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function TemplateReviewVideoBanner({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const classes = getClasses(props);
  const backgroundImage = getString(props.backgroundImage);
  const floatingBoxImage = getString(props.floatingBoxImage);
  const playIconImage = getString(props.playIconImage);
  const { isEditing, attachDragElement } = getPuckMeta(props);
  const [isPlaying, setIsPlaying] = useState(false);

  const resolvedVideo = resolveTemplateVideoSource(getString(props.videoUrl));
  const hasCustomPlayIcon = Boolean(
    playIconImage && playIconImage !== backgroundImage && playIconImage !== floatingBoxImage
  );

  return (
    <section
      ref={attachDragElement}
      className={classes.section || 'relative w-full overflow-visible'}
      style={getNodeStyle(props)}
      data-template-node=""
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#161616]">
        {backgroundImage && (
          <img
            src={backgroundImage}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        )}
        <div aria-hidden="true" className={classes.overlay || 'absolute inset-0 bg-[#161616]/60'} />
      </div>

      {floatingBoxImage && (
        <div
          className={[
            classes.floatingBox ||
              'absolute left-1/2 -translate-x-1/2 -top-14 sm:-top-16 lg:-top-16 w-[90%] sm:w-[80%] lg:w-[760px] aspect-[1920/500] rounded-[4px] overflow-hidden shadow-2xl border border-white/20',
            'z-20 bg-[#1a1a1a]',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <img
            src={floatingBoxImage}
            alt={getString(props.heading) || 'Client review spotlight'}
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-black/25" />
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-20 lg:py-24">
        <div
          className={
            classes.frame ||
            'border border-white/20 rounded-[1px] pt-14 sm:pt-32 pb-12 sm:pb-32 px-6 sm:px-12 text-center'
          }
        >
          {resolvedVideo.kind !== 'none' && (
            <div className="flex justify-center">
              <OverlayPortalButton
                portalEnabled={isEditing}
                type="button"
                aria-label={`Play ${getString(props.heading, 'client review video')}`}
                onClick={() => {
                  if (!preview) {
                    setIsPlaying(true);
                  }
                }}
                className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-full bg-white text-[#1a1a1a] shadow-xl ring-8 ring-white/15 transition-all duration-300 hover:scale-110 hover:bg-[#b5966d] hover:text-white"
              >
                {hasCustomPlayIcon ? (
                  <img
                    src={playIconImage}
                    alt=""
                    aria-hidden="true"
                    className="h-7 w-7 object-contain"
                  />
                ) : (
                  <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true" />
                )}
              </OverlayPortalButton>
            </div>
          )}

          <h2
            className={
              classes.heading ||
              'font-sans text-2xl sm:text-3xl lg:text-[34px] text-white font-bold mt-6 mb-3 tracking-tight'
            }
          >
            {getRenderableContent(props.heading)}
          </h2>
          {hasRenderableContent(props.description) && (
            <p
              className={
                classes.description ||
                'font-sans text-xs sm:text-[13px] text-white/70 max-w-xl mx-auto leading-relaxed'
              }
            >
              {getRenderableContent(props.description)}
            </p>
          )}
        </div>
      </div>

      {!preview && isPlaying && resolvedVideo.kind !== 'none' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={getString(props.heading, 'Video player')}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => {
            setIsPlaying(false);
          }}
        >
          <div
            className="relative aspect-video w-full max-w-4xl overflow-hidden rounded-[4px] bg-black shadow-2xl"
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            {resolvedVideo.kind === 'video' ? (
              <video
                src={resolvedVideo.src}
                controls
                autoPlay
                className="h-full w-full object-cover"
              />
            ) : (
              <iframe
                src={resolvedVideo.src}
                title={getString(props.heading, 'Client review video')}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            )}
            <OverlayPortalButton
              portalEnabled={isEditing}
              type="button"
              aria-label="Close video"
              onClick={() => {
                setIsPlaying(false);
              }}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black/75 text-white transition hover:bg-[#b5966d]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </OverlayPortalButton>
          </div>
        </div>
      )}
    </section>
  );
}

function TemplateConsultationForm({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const classes = getClasses(props);
  const anchorId = getString(props.anchorId);
  const backgroundImage = getString(props.backgroundImage);
  const practiceOptions = Array.isArray(props.practiceOptions)
    ? props.practiceOptions.filter(
        (opt): opt is string => typeof opt === 'string' && opt.trim().length > 0
      )
    : [];
  const { isEditing, puckContext, attachDragElement } = getPuckMeta(props);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [practice, setPractice] = useState(() => practiceOptions[0] ?? '');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: FormActionFeedbackStatus;
    message: string;
  } | null>(null);

  const selectedPractice =
    practice && practiceOptions.includes(practice) ? practice : (practiceOptions[0] ?? '');

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (preview || isSubmitting) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedPhone || !trimmedEmail || !trimmedMessage) {
      setFeedback({
        type: 'error',
        message: 'Please complete all required fields.',
      });
      return;
    }

    if (!validateEmail(trimmedEmail)) {
      setFeedback({
        type: 'error',
        message: 'Please enter a valid email address.',
      });
      return;
    }

    setFeedback(null);
    setIsSubmitting(true);

    try {
      const composedMessage = [
        trimmedPhone ? `Phone: ${trimmedPhone}` : '',
        selectedPractice ? `Practice Area: ${selectedPractice}` : '',
        trimmedMessage,
      ]
        .filter(Boolean)
        .join('\n');

      const result = await executeFormButtonAction({
        submitMode: props.submitMode,
        actionType: props.actionType,
        redirectUrl: typeof props.redirectUrl === 'string' ? props.redirectUrl : undefined,
        puck: puckContext,
        defaultActionType: 'contact',
        payload: {
          name: trimmedName,
          email: trimmedEmail,
          message: composedMessage,
        },
      });

      if (result.status === 'success') {
        if (!result.didRedirect) {
          setSubmitted(true);
        } else {
          setFeedback({ type: 'success', message: result.message });
        }
        if (result.shouldResetForm) {
          setName('');
          setPhone('');
          setEmail('');
          setMessage('');
        }
      } else if (result.status === 'preview') {
        setFeedback({ type: 'preview', message: result.message });
      } else {
        setFeedback({ type: 'error', message: result.message });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClassName =
    classes.input ||
    'w-full bg-[#323232] border border-[#484848] text-white placeholder-gray-300 text-xs sm:text-sm px-4 py-3.5 rounded-[2px] focus:outline-none focus:border-[#b5966d]';

  return (
    <section
      ref={attachDragElement}
      id={anchorId || undefined}
      className={
        classes.section ||
        'relative w-full py-16 sm:py-20 lg:py-24 overflow-hidden scroll-mt-20 bg-[#1a1a1a]'
      }
      style={getNodeStyle(props)}
      data-template-node=""
    >
      {backgroundImage && (
        <img
          src={backgroundImage}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
          loading="lazy"
          decoding="async"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[#161616]/75"
      />
      {classes.overlay && (
        <div aria-hidden="true" className={`pointer-events-none z-0 ${classes.overlay}`} />
      )}

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6">
        <div
          className={
            classes.frame ||
            'border border-white/20 px-6 sm:px-12 lg:px-16 py-14 sm:py-28 rounded-[1px]'
          }
        >
          <div className="text-center">
            <h2
              className={
                classes.heading ||
                'font-sans text-3xl sm:text-4xl lg:text-[42px] font-bold mb-3 tracking-tight text-white'
              }
            >
              {getRenderableContent(props.heading || 'Free Consultation')}
            </h2>
            <div className="mx-auto mb-5 mt-3 h-[2px] w-12 bg-[#b5966d]" aria-hidden="true" />
            {hasRenderableContent(props.description) && (
              <p
                className={
                  classes.description ||
                  'font-sans text-xs sm:text-sm text-gray-200 max-w-xl mx-auto leading-relaxed'
                }
              >
                {getRenderableContent(props.description)}
              </p>
            )}
          </div>

          {submitted ? (
            <div
              role="status"
              className="mx-auto mt-10 max-w-xl rounded-[2px] border border-[#b5966d]/50 bg-[#222222]/95 p-8 text-center text-white"
            >
              <h3 className="font-sans text-xl font-bold text-[#b5966d]">
                {getRenderableContent(props.successHeading || 'Consultation Request Sent')}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-gray-200">
                {getRenderableContent(
                  props.successMessage ||
                    'Thank you for contacting us. One of our attorneys will respond shortly.'
                )}
              </p>
              <OverlayPortalButton
                portalEnabled={isEditing}
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setFeedback(null);
                }}
                className="mt-6 inline-flex cursor-pointer items-center justify-center rounded-[2px] border border-[#b5966d] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#b5966d] transition hover:bg-[#b5966d] hover:text-white"
              >
                {getRenderableContent(props.resetLabel || 'Submit Another Inquiry')}
              </OverlayPortalButton>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                void handleSubmit(e);
              }}
              noValidate
              className="mx-auto mt-10 max-w-2xl space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  name="name"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (feedback) setFeedback(null);
                  }}
                  placeholder={getString(props.namePlaceholder, 'Name*')}
                  aria-label={getString(props.namePlaceholder, 'Name')}
                  className={inputClassName}
                />
                <input
                  type="tel"
                  name="phone"
                  required
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (feedback) setFeedback(null);
                  }}
                  placeholder={getString(props.phonePlaceholder, 'Phone*')}
                  aria-label={getString(props.phonePlaceholder, 'Phone')}
                  className={inputClassName}
                />
                {practiceOptions.length > 0 ? (
                  <select
                    name="practice"
                    value={selectedPractice}
                    onChange={(e) => {
                      setPractice(e.target.value);
                    }}
                    aria-label="Practice Area"
                    className={inputClassName}
                  >
                    {practiceOptions.map((option, idx) => (
                      <option
                        key={`${option}-${String(idx)}`}
                        value={option}
                        className="bg-[#262626] text-white"
                      >
                        {option}
                      </option>
                    ))}
                  </select>
                ) : null}
                <input
                  type="email"
                  name="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (feedback) setFeedback(null);
                  }}
                  placeholder={getString(props.emailPlaceholder, 'Email*')}
                  aria-label={getString(props.emailPlaceholder, 'Email')}
                  className={`${inputClassName} ${practiceOptions.length === 0 ? 'sm:col-span-2' : ''}`}
                />
              </div>

              <textarea
                name="message"
                rows={4}
                required
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (feedback) setFeedback(null);
                }}
                placeholder={getString(props.messagePlaceholder, 'Message*')}
                aria-label={getString(props.messagePlaceholder, 'Message')}
                className={inputClassName}
              />

              <button
                type="submit"
                disabled={isSubmitting}
                className={
                  classes.submitButton ||
                  'w-full bg-[#9f845d] hover:bg-[#8f744e] text-white py-4 text-xs font-bold uppercase tracking-[0.2em] rounded-[2px] transition-all shadow-md disabled:opacity-60'
                }
              >
                {isSubmitting
                  ? 'Submitting...'
                  : getRenderableContent(props.submitLabel || 'SUBMIT NOW')}
              </button>

              {feedback && (
                <div
                  role={feedback.type === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                  className={`rounded-[2px] border px-4 py-3 text-xs sm:text-sm ${
                    feedback.type === 'error'
                      ? 'border-red-400/60 bg-red-950/70 text-red-200'
                      : feedback.type === 'preview'
                        ? 'border-dashed border-white/40 bg-black/50 text-gray-200'
                        : 'border-[#b5966d]/60 bg-black/60 text-white'
                  }`}
                >
                  {feedback.message}
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

function TemplateTeamGrid({ props }: { props: JsonRecord }) {
  const classes = getClasses(props);
  const members = getRecords(props.members);
  const { isEditing, attachDragElement } = getPuckMeta(props);

  const handleLinkClick = isEditing
    ? (e: MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
      }
    : undefined;

  return (
    <div
      ref={attachDragElement}
      className={classes.grid || 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 sm:gap-8'}
      style={getNodeStyle(props)}
      data-template-node=""
    >
      {members.map((member, index) => {
        const socials = getRecords(member.socials);
        const imageSrc = getString(member.image);
        const roleLabel = member.role ?? member.subtitleTag;

        return (
          <article
            key={getString(member.id, `member-${String(index)}`)}
            className={
              classes.card ||
              'bg-white rounded-[2px] overflow-hidden shadow-[0_4px_25px_rgba(0,0,0,0.06)] hover:shadow-[0_12px_35px_rgba(0,0,0,0.12)] transition-all duration-300 group'
            }
          >
            <div className="relative aspect-[4/4.3] w-full overflow-hidden bg-neutral-200">
              {imageSrc && (
                <img
                  src={imageSrc}
                  alt={getString(member.name)}
                  loading="lazy"
                  decoding="async"
                  className={[
                    'h-full w-full',
                    classes.image ||
                      'object-cover object-top grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500 ease-out',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                />
              )}
            </div>

            <div className="px-6 py-6 text-center">
              <h3
                className={
                  classes.name ||
                  'font-sans text-xs sm:text-[13.5px] font-bold uppercase tracking-[2px] text-[#222222] group-hover:text-[#b5966d] transition-colors mb-1.5'
                }
              >
                {getRenderableContent(member.name)}
              </h3>
              {hasRenderableContent(roleLabel) && (
                <p
                  className={
                    classes.tag ||
                    'text-[10px] sm:text-[11px] font-semibold uppercase tracking-[2px] text-[#888888] mb-1'
                  }
                >
                  {getRenderableContent(roleLabel)}
                </p>
              )}
              {hasRenderableContent(member.specialty) && (
                <p className="mb-3.5 text-xs text-[#777777]">
                  {getRenderableContent(member.specialty)}
                </p>
              )}

              {socials.length > 0 && (
                <div className="mt-3 flex items-center justify-center gap-3.5 text-[#888888]">
                  {socials.map((social, sIdx) => {
                    const platform = getString(social.platform, 'linkedin');
                    const href = getString(social.href, '#');
                    const SocialIcon = getSocialIcon(platform);
                    return (
                      <a
                        key={`${platform}-${String(sIdx)}`}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${getString(member.name)} ${platform}`}
                        onClick={handleLinkClick}
                        className="transition-colors hover:text-[#b5966d]"
                      >
                        <SocialIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function TemplateSkillBars({ props }: { props: JsonRecord }) {
  const classes = getClasses(props);
  const skills = getRecords(props.skills);
  const { attachDragElement } = getPuckMeta(props);

  return (
    <div
      ref={attachDragElement}
      className={classes.wrapper || 'space-y-6 lg:pl-4'}
      style={getNodeStyle(props)}
      data-template-node=""
    >
      <div>
        <h2
          className={
            classes.heading ||
            'font-sans text-3xl sm:text-4xl lg:text-[40px] text-[#222222] font-bold tracking-tight leading-tight'
          }
        >
          {getRenderableContent(props.heading)}
        </h2>
        <div className={classes.divider || 'w-12 h-[2px] bg-[#b5966d] mt-4'} aria-hidden="true" />
      </div>

      {hasRenderableContent(props.description) && (
        <p
          className={classes.description || 'text-sm sm:text-[14px] text-[#666666] leading-relaxed'}
        >
          {getRenderableContent(props.description)}
        </p>
      )}

      <div className="space-y-5 pt-2">
        {skills.map((skill, index) => {
          const rawPercent =
            typeof skill.percent === 'number'
              ? skill.percent
              : Number.parseFloat(getString(skill.percent, '0')) || 0;
          const percent = Math.min(100, Math.max(0, Math.round(rawPercent)));

          return (
            <div key={getString(skill.id, `skill-${String(index)}`)}>
              <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-[0.14em] text-[#222222]">
                <span>{getRenderableContent(skill.name)}</span>
                <span>{String(percent)}%</span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={getString(skill.name, 'Skill')}
                className={classes.track || 'h-2 w-full bg-[#ebebeb] rounded-[2px] overflow-hidden'}
              >
                <div
                  className={[
                    classes.fill || 'h-full bg-[#b5966d] rounded-[2px]',
                    'transition-all duration-700',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{ width: `${String(percent)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TemplateCaseStudiesCarousel({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const classes = getClasses(props);
  const items = getRecords(props.items);
  const anchorId = getString(props.anchorId);
  const { isEditing, attachDragElement } = getPuckMeta(props);
  const [startIndex, setStartIndex] = useState(0);

  const handleLinkClick = isEditing
    ? (e: MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
      }
    : undefined;

  const cardsPerView = 3;
  const canSlide = items.length > cardsPerView;
  const safeStart = items.length > 0 ? startIndex % items.length : 0;
  const visibleItems = canSlide
    ? Array.from(
        { length: cardsPerView },
        (_, offset) => items[(safeStart + offset) % items.length]
      ).filter((entry): entry is JsonRecord => entry !== undefined)
    : items;

  return (
    <section
      ref={attachDragElement}
      id={anchorId || undefined}
      className={
        classes.section ||
        'py-16 sm:py-20 lg:py-24 bg-white text-[#1a1a1a] overflow-hidden scroll-mt-20'
      }
      style={getNodeStyle(props)}
      data-template-node=""
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="mx-auto mb-12 max-w-2xl text-center sm:mb-14">
          {hasRenderableContent(props.eyebrow) && (
            <span
              className={
                classes.eyebrow ||
                'text-[#b5966d] uppercase tracking-[0.25em] text-[11px] sm:text-xs font-bold block mb-2'
              }
            >
              {getRenderableContent(props.eyebrow)}
            </span>
          )}
          <h2
            className={
              classes.heading ||
              'font-sans text-3xl sm:text-4xl lg:text-[38px] text-[#222222] font-bold leading-tight tracking-tight'
            }
          >
            {getRenderableContent(props.heading)}
          </h2>
          <div
            className={classes.divider || 'w-12 h-[3px] bg-[#b5966d] mx-auto mt-3'}
            aria-hidden="true"
          />
        </div>

        <div className="relative">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 sm:gap-8">
            {visibleItems.map((item, idx) => {
              const imgSrc = getString(item.image);
              const itemHref = getString(item.href, '#');
              return (
                <a
                  key={getString(item.id, `case-${String(safeStart + idx)}`)}
                  href={itemHref}
                  onClick={handleLinkClick}
                  className={
                    classes.card ||
                    'group bg-white rounded-[6px] overflow-hidden border border-gray-200/80 flex flex-col cursor-pointer h-full'
                  }
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                    {imgSrc && (
                      <img
                        src={imgSrc}
                        alt={getString(item.title)}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/20"
                    />
                  </div>
                  <div className="flex flex-1 items-center justify-center p-5 text-center">
                    <h3
                      className={
                        classes.cardTitle ||
                        'font-sans text-sm sm:text-[15px] font-bold text-[#222222] group-hover:text-[#b5966d] transition-colors leading-snug'
                      }
                    >
                      {getRenderableContent(item.title)}
                    </h3>
                  </div>
                </a>
              );
            })}
          </div>

          {!preview && canSlide && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <OverlayPortalButton
                portalEnabled={isEditing}
                type="button"
                aria-label="Previous case studies"
                onClick={() => {
                  setStartIndex((prev) => (prev - 1 + items.length) % items.length);
                }}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-gray-300 bg-white text-[#222222] transition hover:border-[#b5966d] hover:bg-[#b5966d] hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </OverlayPortalButton>

              <div className="flex items-center gap-2">
                {items.map((item, idx) => {
                  const isActive = idx === safeStart;
                  return (
                    <OverlayPortalButton
                      key={getString(item.id, `case-dot-${String(idx)}`)}
                      portalEnabled={isEditing}
                      type="button"
                      aria-label={`Show case study ${String(idx + 1)}`}
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => {
                        setStartIndex(idx);
                      }}
                      className={`h-2 cursor-pointer rounded-full transition-all ${
                        isActive ? 'w-6 bg-[#b5966d]' : 'w-2 bg-gray-300 hover:bg-gray-400'
                      }`}
                    />
                  );
                })}
              </div>

              <OverlayPortalButton
                portalEnabled={isEditing}
                type="button"
                aria-label="Next case studies"
                onClick={() => {
                  setStartIndex((prev) => (prev + 1) % items.length);
                }}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-gray-300 bg-white text-[#222222] transition hover:border-[#b5966d] hover:bg-[#b5966d] hover:text-white"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </OverlayPortalButton>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function TemplateTestimonialCarousel({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const classes = getClasses(props);
  const testimonials = getRecords(props.testimonials);
  const backgroundImage = getString(props.backgroundImage);
  const { isEditing, attachDragElement } = getPuckMeta(props);
  const autoplayIntervalMs =
    typeof props.autoplayIntervalMs === 'number' && props.autoplayIntervalMs >= 1000
      ? props.autoplayIntervalMs
      : 0;

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (preview || isEditing || autoplayIntervalMs <= 0 || testimonials.length <= 1) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % testimonials.length);
    }, autoplayIntervalMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [autoplayIntervalMs, isEditing, preview, testimonials.length]);

  const safeIndex = testimonials.length > 0 ? activeIndex % testimonials.length : 0;
  const active = testimonials[safeIndex] ?? {
    quote: 'Exemplary legal counsel and dedicated representation.',
    author: 'Client Name',
    role: 'Executive Director',
  };

  return (
    <section
      ref={attachDragElement}
      className={
        classes.section ||
        'relative w-full py-20 sm:py-28 lg:py-32 overflow-hidden text-center select-none bg-[#121212]'
      }
      style={getNodeStyle(props)}
      data-template-node=""
    >
      {backgroundImage && (
        <img
          src={backgroundImage}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
        />
      )}
      <div aria-hidden="true" className={classes.overlay || 'absolute inset-0 bg-[#121212]/80'} />

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6">
        {hasRenderableContent(props.eyebrow) && (
          <span
            className={
              classes.eyebrow ||
              'text-[#b5966d] uppercase tracking-[0.25em] text-[11px] sm:text-xs font-bold block mb-2'
            }
          >
            {getRenderableContent(props.eyebrow)}
          </span>
        )}
        <h2
          className={
            classes.heading ||
            'font-sans text-3xl sm:text-4xl lg:text-[42px] text-white font-bold leading-tight'
          }
        >
          {getRenderableContent(props.heading)}
        </h2>
        <div
          className={classes.divider || 'w-14 h-[2px] bg-[#b5966d] mx-auto mt-4'}
          aria-hidden="true"
        />

        <div className="mt-10">
          <span
            aria-hidden="true"
            className="mb-3 block font-serif text-5xl leading-none text-[#b5966d]"
          >
            “
          </span>
          <blockquote
            className={
              classes.quote ||
              'font-montserrat text-lg sm:text-xl lg:text-2xl text-white/95 leading-relaxed italic mb-8 max-w-2xl mx-auto'
            }
          >
            {getRenderableContent(active.quote)}
          </blockquote>
          <div
            className={
              classes.author || 'font-sans text-base sm:text-lg font-bold text-white tracking-wide'
            }
          >
            {getRenderableContent(active.author)}
          </div>
          {hasRenderableContent(active.role) && (
            <div
              className={
                classes.role ||
                'text-xs uppercase tracking-[0.18em] text-[#b5966d] font-semibold mt-1'
              }
            >
              {getRenderableContent(active.role)}
            </div>
          )}
        </div>

        {!preview && testimonials.length > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <OverlayPortalButton
              portalEnabled={isEditing}
              type="button"
              aria-label="Previous testimonial"
              onClick={() => {
                setActiveIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
              }}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/25 text-white/80 transition hover:border-[#b5966d] hover:text-[#b5966d]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </OverlayPortalButton>

            <div className="flex items-center gap-2">
              {testimonials.map((item, idx) => {
                const isCurrent = idx === safeIndex;
                return (
                  <OverlayPortalButton
                    key={getString(item.id, `testimonial-dot-${String(idx)}`)}
                    portalEnabled={isEditing}
                    type="button"
                    aria-label={`Go to testimonial ${String(idx + 1)}`}
                    aria-current={isCurrent ? 'true' : undefined}
                    onClick={() => {
                      setActiveIndex(idx);
                    }}
                    className={`h-2 cursor-pointer rounded-full transition-all ${
                      isCurrent ? 'w-6 bg-[#b5966d]' : 'w-2 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                );
              })}
            </div>

            <OverlayPortalButton
              portalEnabled={isEditing}
              type="button"
              aria-label="Next testimonial"
              onClick={() => {
                setActiveIndex((prev) => (prev + 1) % testimonials.length);
              }}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/25 text-white/80 transition hover:border-[#b5966d] hover:text-[#b5966d]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </OverlayPortalButton>
          </div>
        )}
      </div>
    </section>
  );
}

function TemplateMapEmbed({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const anchorId = getString(props.anchorId);
  const title = getString(props.title, 'Office Location Map');
  const rawSrc = getString(props.src).trim();
  const className = getString(
    props.className,
    'w-full relative h-[450px] sm:h-[500px] bg-[#f4f4f4] overflow-hidden scroll-mt-24'
  );
  const { isEditing, puckContext, attachDragElement } = getPuckMeta(props);
  const isCardPreview =
    isRecord(puckContext?.metadata) && puckContext.metadata.isCardPreview === true;
  const shouldUseStaticPreview = preview || isCardPreview;

  const [isEditorIframeReady, setIsEditorIframeReady] = useState(() => !isEditing);

  useEffect(() => {
    if (!isEditing || shouldUseStaticPreview) {
      return;
    }

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(
        () => {
          setIsEditorIframeReady(true);
        },
        { timeout: 600 }
      );
      return () => {
        window.cancelIdleCallback(idleId);
      };
    }

    const timerId = setTimeout(() => {
      setIsEditorIframeReady(true);
    }, 180);
    return () => {
      clearTimeout(timerId);
    };
  }, [isEditing, shouldUseStaticPreview]);

  let resolvedSrc = rawSrc;
  if (rawSrc && !rawSrc.includes('output=embed') && !rawSrc.includes('/maps/embed')) {
    const fallbackEmbed = resolveMapEmbedUrl({
      locationMode: 'link',
      googleMapsUrl: rawSrc,
      zoom: 15,
    });
    if (fallbackEmbed.embedUrl) {
      resolvedSrc = fallbackEmbed.embedUrl;
    }
  }

  const showLiveIframe =
    !shouldUseStaticPreview && Boolean(resolvedSrc) && (!isEditing || isEditorIframeReady);

  return (
    <section
      ref={attachDragElement}
      id={anchorId || undefined}
      className={className}
      style={getNodeStyle(props)}
      data-template-node=""
    >
      {!showLiveIframe ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#eceae6] text-[#666666]">
          <MapPin className="h-7 w-7 text-[#b5966d]" aria-hidden="true" />
          <span className="text-xs font-medium">{title}</span>
        </div>
      ) : (
        <iframe
          title={title}
          src={resolvedSrc}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className={`h-full w-full border-0 ${isEditing ? 'pointer-events-none' : ''}`}
        />
      )}
    </section>
  );
}

function TemplateNewsletterForm({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const { puckContext, attachDragElement } = getPuckMeta(props);
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: FormActionFeedbackStatus;
    message: string;
  } | null>(null);

  const placeholder = getString(props.placeholder, 'Your Email Address');
  const successMessage = getString(props.successMessage, 'Thank you for subscribing!');

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (preview || isSubmitting) {
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !validateEmail(trimmedEmail)) {
      setFeedback({
        type: 'error',
        message: 'Please enter a valid email address.',
      });
      return;
    }

    setFeedback(null);
    setIsSubmitting(true);

    try {
      const result = await executeFormButtonAction({
        submitMode: props.submitMode,
        actionType: props.actionType,
        redirectUrl: typeof props.redirectUrl === 'string' ? props.redirectUrl : undefined,
        puck: puckContext,
        defaultActionType: 'subscribe',
        payload: { email: trimmedEmail },
      });

      if (result.status === 'success') {
        setFeedback({
          type: 'success',
          message: result.didRedirect ? result.message : successMessage,
        });
        if (result.shouldResetForm) {
          setEmail('');
        }
      } else if (result.status === 'preview') {
        setFeedback({ type: 'preview', message: result.message });
      } else {
        setFeedback({ type: 'error', message: result.message });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div ref={attachDragElement} style={getNodeStyle(props)} data-template-node="">
      <form
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        noValidate
        className="max-w-[420px]"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="email"
            name="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (feedback) setFeedback(null);
            }}
            placeholder={placeholder}
            aria-label={placeholder}
            className="flex-1 rounded-[2px] border border-[#e5e5e5] bg-white px-4 py-3.5 text-xs text-[#222222] placeholder-[#999999] focus:border-[#b1976b] focus:outline-none sm:text-[13px]"
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="shrink-0 rounded-[2px] bg-[#b1976b] px-6 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#977e55] disabled:opacity-60"
          >
            {isSubmitting ? '...' : getRenderableContent(props.buttonLabel || 'SUBSCRIBE')}
          </button>
        </div>

        {feedback && (
          <p
            role={feedback.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`mt-2.5 text-xs ${
              feedback.type === 'error'
                ? 'text-red-600'
                : feedback.type === 'preview'
                  ? 'text-[#666666]'
                  : 'font-medium text-[#222222]'
            }`}
          >
            {feedback.message}
          </p>
        )}
      </form>
    </div>
  );
}

function TemplateArticleList({ props }: { props: JsonRecord }) {
  const articles = getRecords(props.articles);
  const { isEditing, attachDragElement } = getPuckMeta(props);

  const handleLinkClick = isEditing
    ? (e: MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
      }
    : undefined;

  return (
    <div
      ref={attachDragElement}
      className="mb-5 space-y-5"
      style={getNodeStyle(props)}
      data-template-node=""
    >
      {articles.map((article, index) => {
        const href = getString(article.href, '#');
        const imgSrc = getString(article.image);
        return (
          <article
            key={getString(article.id, `article-${String(index)}`)}
            className="group flex items-start gap-4"
          >
            {imgSrc && (
              <a
                href={href}
                onClick={handleLinkClick}
                className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[2px] bg-neutral-100"
              >
                <img
                  src={imgSrc}
                  alt={getString(article.title)}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </a>
            )}
            <div className="min-w-0 flex-1">
              <h4 className="mb-1.5 font-sans text-sm font-semibold leading-snug text-[#222222] sm:text-[15px]">
                <a
                  href={href}
                  onClick={handleLinkClick}
                  className="transition-colors hover:text-[#b1976b]"
                >
                  {getRenderableContent(article.title)}
                </a>
              </h4>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#999999]">
                {hasRenderableContent(article.date) && (
                  <span>{getRenderableContent(article.date)}</span>
                )}
                {hasRenderableContent(article.author) && (
                  <span>• {getRenderableContent(article.author)}</span>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function TemplateNodeViewImpl({ node, preview = false }: { node: unknown; preview?: boolean }) {
  if (!isRecord(node) || typeof node.type !== 'string' || !isRecord(node.props)) {
    return null;
  }

  const props = node.props;
  switch (node.type) {
    case 'NavHeader':
      return <TemplateHeader props={props} preview={preview} />;
    case 'Container':
      return <TemplateContainer props={props} preview={preview} />;
    case 'TextNode':
      return <TemplateText props={props} preview={preview} />;
    case 'LinkNode':
      return <TemplateLink props={props} preview={preview} />;
    case 'ImageNode':
      return <TemplateImage props={props} />;
    case 'OrbitalShowcase':
      return <TemplateOrbital props={props} preview={preview} />;
    case 'AccordionList':
      return <TemplateAccordionList props={props} />;
    case 'TabbedAccordion':
      return <TemplateTabbedAccordion props={props} />;
    case 'HeroSlider':
      return <TemplateHeroSlider props={props} preview={preview} />;
    case 'VideoFeatureCard':
      return <TemplateVideoFeatureCard props={props} preview={preview} />;
    case 'ReviewVideoBanner':
      return <TemplateReviewVideoBanner props={props} preview={preview} />;
    case 'ConsultationForm':
      return <TemplateConsultationForm props={props} preview={preview} />;
    case 'TeamGrid':
      return <TemplateTeamGrid props={props} />;
    case 'SkillBars':
      return <TemplateSkillBars props={props} />;
    case 'CaseStudiesCarousel':
      return <TemplateCaseStudiesCarousel props={props} preview={preview} />;
    case 'TestimonialCarousel':
      return <TemplateTestimonialCarousel props={props} preview={preview} />;
    case 'MapEmbed':
      return <TemplateMapEmbed props={props} preview={preview} />;
    case 'NewsletterForm':
      return <TemplateNewsletterForm props={props} preview={preview} />;
    case 'ArticleList':
      return <TemplateArticleList props={props} />;
    case 'Contact1':
      return <Contact1 {...(props as unknown as Contact1Props)} />;
    case 'Footer2':
      return <Footer2 {...(props as unknown as Footer2Props)} />;
    default:
      return getNodeContent(props.content, preview);
  }
}

export const TemplateNodeView = memo(TemplateNodeViewImpl);

export default TemplateNodeView;
