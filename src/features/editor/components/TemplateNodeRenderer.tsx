import {
  createElement,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { registerOverlayPortal, type SlotComponent } from '@puckeditor/core';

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

function getClasses(props: JsonRecord): Record<string, string> {
  const styles = isRecord(props.styles) ? props.styles : {};
  const classes = isRecord(styles.classes) ? styles.classes : {};
  return Object.fromEntries(
    Object.entries(classes).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string'
    )
  );
}

function toStyle(value: unknown): CSSProperties {
  if (!isRecord(value)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string | number] =>
        typeof entry[1] === 'string' || typeof entry[1] === 'number'
    )
  );
}

function getNodeStyle(props: JsonRecord): CSSProperties {
  const styles = isRecord(props.styles) ? props.styles : {};
  return { ...toStyle(styles.vars), ...toStyle(props.style) };
}

function getSafeTag(value: unknown, fallback: SafeTag): SafeTag {
  const tag = getString(value, fallback);
  return safeTags[tag] ?? fallback;
}

function getPositionedAttr(className: string): 'absolute' | 'sticky' | 'fixed' | undefined {
  if (!className) {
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
  attachDragElement: ((element: Element | null) => void) | undefined;
} {
  const puck = isRecord(props.puck) ? props.puck : null;
  const isEditing = puck?.isEditing === true;
  const attachDragElement =
    typeof puck?.dragRef === 'function'
      ? (puck.dragRef as (element: Element | null) => void)
      : undefined;
  return { isEditing, attachDragElement };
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
    return registerOverlayPortal(ref.current);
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
  const { attachDragElement } = getPuckMeta(props);
  const positioned = getPositionedAttr(className);

  if (!preview && typeof props.content === 'function') {
    return (
      <>
        {invokeSlot(props.content as SlotComponent, {
          as: tag,
          ref: attachDragElement,
          minEmptyHeight: 0,
          id: id || undefined,
          className: className || undefined,
          style: getNodeStyle(props),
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
      style: getNodeStyle(props),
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
      className={classes.header}
      style={getNodeStyle(props)}
      data-template-node=""
      data-template-positioned={positioned}
    >
      <div className={classes.container}>
        <div className={classes.bar}>
          <a
            href={brandHref}
            onClick={(e) => {
              handleLinkClick(e, brandHref);
            }}
            className={classes.brandLink}
            aria-label={getString(props.brandAriaLabel) || undefined}
          >
            <span className={classes.emblem} aria-hidden="true">
              <ScalesEmblemIcon className={classes.emblemIcon} />
            </span>
            <span className={classes.brandTextCol}>
              <span className={classes.brandTitle}>{getRenderableContent(props.brandTitle)}</span>
              {hasRenderableContent(props.brandSubtitle) && (
                <span className={classes.brandSubtitle}>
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
              preview ? 'flex items-center gap-3 text-[9px] text-slate-600' : classes.desktopNav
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
                  className={classes.desktopCtaButton}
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
                  {mobileOpen ? 'Close' : 'Menu'}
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
                  <span className={classes.mobileNavIndex}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </a>
              );
            })}
          </nav>
          <div className={classes.mobileDrawerFooter}>
            <div className={classes.mobileAddressBox}>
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

export function TemplateNodeView({ node, preview = false }: { node: unknown; preview?: boolean }) {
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
    default:
      return getNodeContent(props.content, preview);
  }
}
