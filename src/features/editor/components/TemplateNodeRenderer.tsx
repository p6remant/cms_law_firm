import React, {
  isValidElement,
  useEffect,
  useState,
  type ComponentType,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';

type JsonRecord = Record<string, unknown>;
type SlotComponentType = ComponentType<Record<string, unknown>>;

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

const LEGACY_TEMPLATE_UNSPLASH_URLS = new Set([
  'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=800&q=80',
]);

const DEFAULT_TEMPLATE_IMAGE = '/images/banner.jpeg';

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function getRawTextString(value: unknown): string | undefined {
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number') {
    return String(value);
  }
  if (isValidElement<{ value?: unknown }>(value)) {
    if (typeof value.props.value === 'string') {
      return value.props.value;
    }
    if (typeof value.props.value === 'number') {
      return String(value.props.value);
    }
  }
  return undefined;
}

function getRenderable(value: unknown, fallback: ReactNode = ''): ReactNode {
  if (typeof value === 'string' || typeof value === 'number') {
    return value;
  }
  if (isValidElement(value)) {
    return value;
  }
  return fallback;
}

function isSlotComponent(value: unknown): value is SlotComponentType {
  return typeof value === 'function';
}

function getDragRef(props: JsonRecord): ((element: Element | null) => void) | undefined {
  if (isRecord(props.puck) && typeof props.puck.dragRef === 'function') {
    return props.puck.dragRef as (element: Element | null) => void;
  }
  return undefined;
}

function isPuckEditing(props: JsonRecord): boolean {
  return isRecord(props.puck) && props.puck.isEditing === true;
}

function handleEditorSafeLinkClick(event: MouseEvent<HTMLAnchorElement>) {
  const anchor = event.currentTarget;
  const isInIframe = typeof window !== 'undefined' && anchor.ownerDocument !== window.top?.document;
  const isInPuckCanvas = Boolean(anchor.closest('[data-puck-entry]'));
  if (isInIframe || isInPuckCanvas) {
    event.preventDefault();
  }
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

function resolveImageSrc(props: JsonRecord): string {
  const rawSrc = getString(props.src).trim();
  if (!rawSrc || LEGACY_TEMPLATE_UNSPLASH_URLS.has(rawSrc)) {
    return DEFAULT_TEMPLATE_IMAGE;
  }
  return rawSrc;
}

function ScalesEmblem({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      <circle cx="14" cy="14" r="12" stroke="currentColor" strokeWidth="1.2" />
      <line x1="14" y1="6" x2="14" y2="21" stroke="currentColor" strokeWidth="1.2" />
      <line x1="8" y1="10" x2="20" y2="10" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M8 10L6.2 14.5H9.8L8 10Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M20 10L18.2 14.5H21.8L20 10Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <line x1="10.5" y1="21" x2="17.5" y2="21" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function getNodeContent(value: unknown, preview: boolean) {
  return getRecords(value).map((child, index) => {
    const childProps = isRecord(child.props) ? child.props : {};
    const key =
      getString(childProps.id) ||
      getString(child.id) ||
      `${getString(child.type, 'node')}-${String(index)}`;
    return <TemplateNodeView key={key} node={child} preview={preview} />;
  });
}

function TemplateContainer({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const tag = getSafeTag(props.as, 'div');
  const className = getString(props.className);
  const id = getString(props.anchorId);
  const ariaLabel = getString(props.ariaLabel);
  const ariaLabelledBy = getString(props.ariaLabelledBy);
  const ariaHidden = typeof props.ariaHidden === 'boolean' ? props.ariaHidden : undefined;
  const dragRef = getDragRef(props);

  if (!preview && isSlotComponent(props.content) && ariaHidden !== true) {
    const ContentSlot = props.content;
    return (
      <ContentSlot
        as={tag}
        ref={dragRef}
        id={id || undefined}
        className={className || undefined}
        style={getNodeStyle(props)}
        minEmptyHeight={0}
        aria-label={ariaLabel || undefined}
        aria-labelledby={ariaLabelledBy || undefined}
        aria-hidden={ariaHidden}
      />
    );
  }

  return React.createElement(
    tag,
    {
      ref: dragRef,
      id: id || undefined,
      className: className || undefined,
      style: getNodeStyle(props),
      'aria-label': ariaLabel || undefined,
      'aria-labelledby': ariaLabelledBy || undefined,
      'aria-hidden': ariaHidden,
    },
    Array.isArray(props.content) ? getNodeContent(props.content, preview) : undefined
  );
}

function TemplateText({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const tag = getSafeTag(props.tag, 'p');
  const dragRef = getDragRef(props);
  const rawText = getRawTextString(props.text);
  const ariaHidden = typeof props.ariaHidden === 'boolean' ? props.ariaHidden : undefined;
  const id = getString(props.anchorId) || undefined;
  const className = getString(props.className) || undefined;
  const style = getNodeStyle(props);

  if (rawText === undefined) {
    if (!preview && isSlotComponent(props.content)) {
      const ContentSlot = props.content;
      return React.createElement(
        tag,
        {
          ref: dragRef,
          id,
          className,
          style,
          'aria-hidden': ariaHidden,
        },
        <ContentSlot as="span" className="contents" minEmptyHeight={0} />
      );
    }

    if (Array.isArray(props.content)) {
      return React.createElement(
        tag,
        {
          ref: dragRef,
          id,
          className,
          style,
          'aria-hidden': ariaHidden,
        },
        getNodeContent(props.content, preview)
      );
    }
  }

  const isDecorativeEmpty = ariaHidden === true && (rawText === '' || rawText === undefined);

  return React.createElement(
    tag,
    {
      ref: dragRef,
      id,
      className,
      style,
      'aria-hidden': ariaHidden,
    },
    isDecorativeEmpty ? undefined : getRenderable(props.text)
  );
}

function TemplateLink({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const href = getString(props.href, '#');
  const arrow = getString(props.arrow);
  const external = props.external === true || props.target === '_blank';
  const dragRef = getDragRef(props);
  const rawText = getRawTextString(props.text);
  const className = getString(props.className) || undefined;
  const style = getNodeStyle(props);
  const ariaLabel = getString(props.ariaLabel) || undefined;
  const target = external ? '_blank' : getString(props.target) || undefined;
  const rel = external ? 'noopener noreferrer' : undefined;

  if (rawText === undefined) {
    if (!preview && isSlotComponent(props.content)) {
      const ContentSlot = props.content;
      return (
        <a
          ref={dragRef}
          href={href}
          target={target}
          rel={rel}
          className={className}
          style={style}
          aria-label={ariaLabel}
          onClick={handleEditorSafeLinkClick}
        >
          <ContentSlot as="span" className="contents" minEmptyHeight={0} />
        </a>
      );
    }

    if (Array.isArray(props.content)) {
      return (
        <a
          ref={dragRef}
          href={href}
          target={target}
          rel={rel}
          className={className}
          style={style}
          aria-label={ariaLabel}
          onClick={handleEditorSafeLinkClick}
        >
          {getNodeContent(props.content, preview)}
        </a>
      );
    }
  }

  if (arrow && arrow !== 'none') {
    return (
      <a
        ref={dragRef}
        href={href}
        target={target}
        rel={rel}
        className={className}
        style={style}
        aria-label={ariaLabel}
        onClick={handleEditorSafeLinkClick}
      >
        <span>{getRenderable(props.text)}</span>
        <span className={getString(props.arrowClassName) || undefined} aria-hidden="true">
          {arrow === 'right' ? '→' : arrow === 'up-right' ? '↗' : arrow}
        </span>
      </a>
    );
  }

  return (
    <a
      ref={dragRef}
      href={href}
      target={target}
      rel={rel}
      className={className}
      style={style}
      aria-label={ariaLabel}
      onClick={handleEditorSafeLinkClick}
    >
      {getRenderable(props.text)}
    </a>
  );
}

function TemplateImage({ props }: { props: JsonRecord }) {
  const fill = props.fill !== false;
  const alt = getString(props.alt);
  const wrapperClassName = getString(props.wrapperClassName);
  const wrapperStyle = { ...getNodeStyle(props), ...toStyle(props.wrapperStyle) };
  const imageClassName = [
    getString(props.imageClassName),
    fill ? 'absolute inset-0 h-full w-full' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const overlayClassName = getString(props.overlayClassName);
  const hasOverlay = Boolean(overlayClassName) || isRecord(props.overlayStyle);

  return (
    <div
      ref={getDragRef(props)}
      aria-hidden={alt === '' ? true : undefined}
      className={wrapperClassName || undefined}
      style={wrapperStyle}
    >
      <img
        src={resolveImageSrc(props)}
        alt={alt}
        width={!fill && typeof props.width === 'number' ? props.width : undefined}
        height={!fill && typeof props.height === 'number' ? props.height : undefined}
        sizes={getString(props.sizes) || undefined}
        className={imageClassName || undefined}
        loading={props.priority === true ? 'eager' : 'lazy'}
        decoding="async"
      />
      {hasOverlay && (
        <div
          aria-hidden="true"
          className={overlayClassName || undefined}
          style={toStyle(props.overlayStyle)}
        />
      )}
    </div>
  );
}

function TemplateHeader({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const classes = getClasses(props);
  const links = getRecords(props.links);
  const brandTitle = getRenderable(props.brandTitle);
  const brandSubtitle = getRenderable(props.brandSubtitle);
  const brandSecondarySubtitle = getRenderable(props.brandSecondarySubtitle);
  const brandHref = getString(props.brandHref, '#');
  const brandAriaLabel = getString(props.brandAriaLabel);
  const ctaLabel = getRenderable(props.ctaLabel);
  const ctaHref = getString(props.ctaHref, '#');
  const mobileFooterLine1 = getRenderable(props.mobileFooterLine1);
  const mobileFooterLine2 = getRenderable(props.mobileFooterLine2);
  const mobileCtaLabel = getRenderable(props.mobileCtaLabel, ctaLabel);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeHref, setActiveHref] = useState(() => getString(links[0]?.href));

  useEffect(() => {
    const trackedSectionIds = Array.isArray(props.trackedSectionIds)
      ? props.trackedSectionIds.filter((item): item is string => typeof item === 'string')
      : [];
    if (preview || trackedSectionIds.length === 0 || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const elements = trackedSectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveHref(`#${visible[0].target.id}`);
        }
      },
      {
        rootMargin: '-25% 0px -60% 0px',
        threshold: [0.1, 0.25, 0.5],
      }
    );

    elements.forEach((el) => {
      observer.observe(el);
    });
    return () => {
      observer.disconnect();
    };
  }, [preview, props.trackedSectionIds]);

  return (
    <header ref={getDragRef(props)} className={classes.header} style={getNodeStyle(props)}>
      <div className={classes.container}>
        <div className={classes.bar}>
          <a
            href={brandHref}
            className={classes.brandLink}
            aria-label={brandAriaLabel || undefined}
            onClick={handleEditorSafeLinkClick}
          >
            <span className={classes.emblemWrapper || classes.emblem} aria-hidden="true">
              <ScalesEmblem className={classes.emblemSvg || classes.emblemIcon || 'h-5 w-5'} />
            </span>
            <div className={classes.brandTextCol}>
              <span className={classes.brandTitle}>{brandTitle}</span>
              <span className={classes.brandSubtitle}>{brandSubtitle}</span>
              {Boolean(brandSecondarySubtitle) && (
                <span className={classes.brandSecondarySubtitle}>{brandSecondarySubtitle}</span>
              )}
            </div>
          </a>

          <nav
            aria-label={getString(props.navAriaLabel) || 'Primary navigation'}
            className={
              preview ? 'flex items-center gap-3 text-[9px] text-slate-600' : classes.desktopNav
            }
          >
            {links.map((link, index) => {
              const linkHref = getString(link.href, '#');
              const isActive = activeHref === linkHref;
              return (
                <a
                  key={getString(link.id, `link-${String(index)}`)}
                  href={linkHref}
                  onClick={handleEditorSafeLinkClick}
                  className={[
                    classes.navLinkBase,
                    isActive ? classes.navLinkActive : classes.navLinkInactive,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {getRenderable(link.label)}
                </a>
              );
            })}
          </nav>

          {!preview && (
            <>
              <div className={classes.desktopActionWrapper}>
                <a
                  href={ctaHref}
                  onClick={handleEditorSafeLinkClick}
                  className={classes.desktopCtaButton}
                >
                  <span>{ctaLabel}</span>
                </a>
              </div>
              <button
                type="button"
                className={[classes.mobileToggleBtn, 'pointer-events-auto']
                  .filter(Boolean)
                  .join(' ')}
                aria-expanded={mobileMenuOpen}
                aria-label="Toggle navigation menu"
                onClick={() => {
                  setMobileMenuOpen((prev) => !prev);
                }}
              >
                <span>{mobileMenuOpen ? 'Close' : 'Menu'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {!preview && mobileMenuOpen && (
        <div className={classes.mobileDrawer}>
          <nav
            aria-label={getString(props.mobileNavAriaLabel) || 'Mobile navigation'}
            className={classes.mobileNavList}
          >
            {links.map((link, index) => (
              <a
                key={getString(link.id, `mobile-link-${String(index)}`)}
                href={getString(link.href, '#')}
                className={[classes.mobileNavLink, 'pointer-events-auto'].filter(Boolean).join(' ')}
                onClick={(event) => {
                  handleEditorSafeLinkClick(event);
                  setMobileMenuOpen(false);
                }}
              >
                <span>{getRenderable(link.label)}</span>
                <span className={classes.mobileNavIndex}>{String(index + 1).padStart(2, '0')}</span>
              </a>
            ))}
            <div className={classes.mobileDrawerFooter}>
              <div className={classes.mobileAddressBox}>
                {Boolean(mobileFooterLine1) && <p>{mobileFooterLine1}</p>}
                {Boolean(mobileFooterLine2) && (
                  <p className={classes.mobileAddressSecondary}>{mobileFooterLine2}</p>
                )}
              </div>
              <a
                href={ctaHref}
                className={[classes.mobileCtaButton, 'pointer-events-auto']
                  .filter(Boolean)
                  .join(' ')}
                onClick={(event) => {
                  handleEditorSafeLinkClick(event);
                  setMobileMenuOpen(false);
                }}
              >
                <span>{mobileCtaLabel}</span>
                <span aria-hidden="true">→</span>
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

function TemplateOrbital({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const classes = getClasses(props);
  const items = getRecords(props.items);
  const slots = getRecords(props.slots);
  const initialStartIndex =
    typeof props.initialStartIndex === 'number' ? props.initialStartIndex : 0;
  const rotateIntervalMs =
    typeof props.rotateIntervalMs === 'number' ? props.rotateIntervalMs : 3600;
  const [startIndex, setStartIndex] = useState(initialStartIndex);
  const isEditing = isPuckEditing(props);

  useEffect(() => {
    if (preview || isEditing || items.length <= slots.length || rotateIntervalMs <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setStartIndex((prev) => (prev + 1) % items.length);
    }, rotateIntervalMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [preview, isEditing, items.length, slots.length, rotateIntervalMs]);

  const rawCenterMain = getRawTextString(props.centerMainLabel);
  const visibleCards = slots
    .map((_, offset) => (items.length > 0 ? items[(startIndex + offset) % items.length] : null))
    .filter((card): card is JsonRecord => card !== null);

  if (preview) {
    return (
      <div className={classes.wrapper} style={getNodeStyle(props)}>
        <div className="relative mx-auto aspect-square w-full max-w-[490px]">
          <div className="absolute left-1/2 top-1/2 h-[78%] w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/20" />
          <div className="absolute left-1/2 top-1/2 h-[64%] w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-accent/30" />
          <div className="absolute left-1/2 top-1/2 h-[39%] w-[39%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10" />
          <span className="absolute left-[18%] top-[24%] h-3 w-3 rounded-full border-2 border-white bg-accent shadow-sm" />
          <span className="absolute bottom-[18%] right-[22%] h-3 w-3 rounded-full border-2 border-white bg-accent shadow-sm" />
          <span className="absolute right-[20%] top-[19%] h-3 w-3 rounded-full border-2 border-white bg-accent shadow-sm" />
          <span className="absolute left-1/2 top-1/2 flex h-[36%] w-[36%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-accent text-center text-white shadow-md">
            <span className="text-[9px] font-medium uppercase tracking-[0.2em]">
              {getRenderable(props.centerTopLabel)}
            </span>
            <span className="mt-1 whitespace-pre-line font-serif text-2xl italic leading-tight">
              {getRenderable(props.centerMainLabel)}
            </span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div ref={getDragRef(props)} className={classes.wrapper} style={getNodeStyle(props)}>
      <div className={classes.orbitalContainer}>
        <div className={classes.outerRing} aria-hidden="true" />
        <div className={classes.innerRing} aria-hidden="true" />
        <div className={classes.haloRing} aria-hidden="true" />
        <a
          href={getString(props.centerHref, '#')}
          onClick={handleEditorSafeLinkClick}
          className={classes.centerHub}
        >
          <span className={classes.centerHubTopLabel}>{getRenderable(props.centerTopLabel)}</span>
          <span className={classes.centerHubMainLabel}>
            {rawCenterMain
              ? rawCenterMain.split('\n').map((line, i, arr) => (
                  <React.Fragment key={i}>
                    {line}
                    {i < arr.length - 1 ? <br /> : null}
                  </React.Fragment>
                ))
              : getRenderable(props.centerMainLabel)}
          </span>
        </a>
        {visibleCards.map((item, index) => {
          const slot = slots[index];
          if (!slot) {
            return null;
          }
          const floatStyle: CSSProperties = {};
          const floatDelay = getString(slot.floatDelay);
          const floatDuration = getString(slot.floatDuration);
          if (floatDelay) {
            floatStyle.animationDelay = floatDelay;
          }
          if (floatDuration) {
            floatStyle.animationDuration = floatDuration;
          }
          return (
            <div
              key={`${String(index)}-${getString(item.id, getString(item.number))}`}
              className={[classes.orbitalSlotBase, getString(slot.positionClass)]
                .filter(Boolean)
                .join(' ')}
            >
              <div className={classes.orbitalFloatWrapper} style={floatStyle}>
                <a
                  href={getString(item.href, '#')}
                  onClick={handleEditorSafeLinkClick}
                  className={classes.orbitalCard}
                >
                  <span className={classes.orbitalCardNumber}>{getRenderable(item.number)}</span>
                  <span className={classes.orbitalCardTitle}>{getRenderable(item.label)}</span>
                </a>
              </div>
            </div>
          );
        })}
      </div>

      <div className={classes.mobileContainer}>
        <div className={classes.mobileHeaderBar}>
          <div>
            <p className={classes.mobileHeaderTopLabel}>{getRenderable(props.centerTopLabel)}</p>
            <p className={classes.mobileHeaderTitle}>
              {rawCenterMain
                ? rawCenterMain.replace('\n', ' ')
                : getRenderable(props.centerMainLabel)}
            </p>
          </div>
          <a
            href={getString(props.centerHref, '#')}
            onClick={handleEditorSafeLinkClick}
            className={classes.mobileHeaderLink}
          >
            {getRenderable(props.mobileViewAllLabel)} →
          </a>
        </div>
        <div className={classes.mobileCardsGrid}>
          {visibleCards.map((item, index) => (
            <a
              key={`${String(index)}-${getString(item.id, getString(item.number))}`}
              href={getString(item.href, '#')}
              onClick={handleEditorSafeLinkClick}
              style={{ animationDelay: `${String(index * 0.4)}s` }}
              className={classes.mobileCard}
            >
              <span className={classes.mobileCardNumber}>{getRenderable(item.number)}</span>
              <span className={classes.mobileCardTitle}>{getRenderable(item.label)}</span>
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
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const defaultId = getString(props.defaultExpandedId);
    return defaultId ? { [defaultId]: true } : {};
  });

  const expandLabel = getRenderable(props.expandLabel, 'Examine statutory scope & counsel');
  const collapseLabel = getRenderable(props.collapseLabel, 'Close statutory details');
  const inlineSidePrefix = getRenderable(props.inlineSidePrefix, 'Lead:');

  const toggleItem = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div ref={getDragRef(props)} className={classes.listWrapper} style={getNodeStyle(props)}>
      {items.map((item, index) => {
        const itemId = getString(item.id, `item-${String(index)}`);
        const isExpanded = Boolean(expandedIds[itemId]);
        const bullets = Array.isArray(item.bullets) ? item.bullets : [];

        return (
          <article
            key={itemId}
            id={getString(item.anchorId) || undefined}
            className={classes.article}
          >
            <div className={classes.articleGrid}>
              <div className={classes.articleLeftCol}>
                <div className={classes.titleRow}>
                  <span className={classes.itemNumber}>{getRenderable(item.number)}</span>
                  <div>
                    <h3 className={classes.itemTitle}>{getRenderable(item.title)}</h3>
                    {Boolean(item.subtitle) && (
                      <p className={classes.itemSubtitle}>{getRenderable(item.subtitle)}</p>
                    )}
                  </div>
                </div>
                {(Boolean(item.metaLabel) || Boolean(item.metaText)) && (
                  <div className={classes.metaBox}>
                    {Boolean(item.metaLabel) && (
                      <p className={classes.metaLabel}>{getRenderable(item.metaLabel)}</p>
                    )}
                    {Boolean(item.metaText) && (
                      <p className={classes.metaText}>{getRenderable(item.metaText)}</p>
                    )}
                  </div>
                )}
              </div>

              <div className={classes.articleRightCol}>
                <p className={classes.itemDescription}>{getRenderable(item.description)}</p>
                {Boolean(item.secondaryDescription) && (
                  <p className={classes.itemSecondaryDescription}>
                    {getRenderable(item.secondaryDescription)}
                  </p>
                )}

                {isExpanded && (
                  <div className={classes.expandedPanel}>
                    <div className={classes.expandedGrid}>
                      <div className={classes.expandedLeftCol}>
                        {Boolean(item.detailHeading) && (
                          <h4 className={classes.detailHeading}>
                            {getRenderable(item.detailHeading)}
                          </h4>
                        )}
                        <ul className={classes.bulletsList}>
                          {bullets.map((bullet, bulletIndex) => {
                            const bulletRecord = isRecord(bullet) ? bullet : null;
                            const bulletText = bulletRecord
                              ? getRenderable(bulletRecord.text, getRenderable(bulletRecord.label))
                              : getRenderable(bullet);
                            return (
                              <li
                                key={getString(bulletRecord?.id, `bullet-${String(bulletIndex)}`)}
                                className={classes.bulletItem}
                              >
                                <span className={classes.bulletMarker} aria-hidden="true">
                                  —
                                </span>
                                <span>{bulletText}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      <div className={classes.expandedRightCol}>
                        <div>
                          {Boolean(item.sideMetaLabel) && (
                            <p className={classes.sideMetaLabel}>
                              {getRenderable(item.sideMetaLabel)}
                            </p>
                          )}
                          {Boolean(item.sideMetaValue) && (
                            <p className={classes.sideMetaValue}>
                              {getRenderable(item.sideMetaValue)}
                            </p>
                          )}
                        </div>
                        {Boolean(item.actionLabel) && (
                          <a
                            href={getString(item.actionHref, '#')}
                            onClick={handleEditorSafeLinkClick}
                            className={[classes.actionLink, 'pointer-events-auto']
                              .filter(Boolean)
                              .join(' ')}
                          >
                            <span>{getRenderable(item.actionLabel)}</span>
                            <span aria-hidden="true">→</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className={classes.controlsRow}>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => {
                      toggleItem(itemId);
                    }}
                    className={[classes.toggleButton, 'pointer-events-auto']
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <span>{isExpanded ? collapseLabel : expandLabel}</span>
                    <span className={classes.toggleSymbol} aria-hidden="true">
                      {isExpanded ? '−' : '+'}
                    </span>
                  </button>

                  {Boolean(item.sideMetaValue) && (
                    <span className={classes.inlineSideNote}>
                      {inlineSidePrefix} {getRenderable(item.sideMetaValue)}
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
  const [activeCategoryId, setActiveCategoryId] = useState(() => {
    const defaultCategoryId = getString(props.defaultCategoryId);
    return defaultCategoryId || getString(categories[0]?.id);
  });
  const activeCategory = categories.find((category) => category.id === activeCategoryId);
  const visibleItems = items.filter((item) => item.categoryId === activeCategoryId);

  const [openIds, setOpenIds] = useState<Record<string, boolean>>(() => {
    const defaultExpandedItemId = getString(props.defaultExpandedItemId);
    if (defaultExpandedItemId) {
      return { [defaultExpandedItemId]: true };
    }
    const firstCategory = getString(categories[0]?.id);
    const firstItem = items.find((item) => item.categoryId === firstCategory);
    const firstId = getString(firstItem?.id);
    return firstId ? { [firstId]: true } : {};
  });

  const toggleItem = (id: string) => {
    setOpenIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div ref={getDragRef(props)} className={classes.mainGrid} style={getNodeStyle(props)}>
      <div className={classes.leftCol}>
        <p className={classes.filterHeading}>{getRenderable(props.filterHeading)}</p>
        <div
          className={classes.tablist}
          role="tablist"
          aria-label={getString(props.tablistAriaLabel) || 'Question categories'}
        >
          {categories.map((category, index) => {
            const categoryId = getString(category.id, `category-${String(index)}`);
            const active = categoryId === activeCategoryId;
            return (
              <button
                key={categoryId}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveCategoryId(categoryId);
                }}
                className={[
                  classes.tabButtonBase,
                  active ? classes.tabButtonActive : classes.tabButtonInactive,
                  'pointer-events-auto',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className={classes.tabLabel}>{getRenderable(category.label)}</span>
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
              </button>
            );
          })}
        </div>
        {activeCategory && (
          <div className={classes.scopeBox}>
            <p className={classes.scopeHeading}>{getRenderable(props.scopeHeading)}</p>
            <p className={classes.scopeDescription}>{getRenderable(activeCategory.description)}</p>
          </div>
        )}
      </div>

      <div className={classes.rightCol}>
        <div className={classes.accordionList}>
          {visibleItems.map((item, index) => {
            const questionId = getString(item.id, `question-${String(index)}`);
            const isOpen = Boolean(openIds[questionId]);
            return (
              <div key={questionId} className={classes.questionItem}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    toggleItem(questionId);
                  }}
                  className={[classes.questionTrigger, 'pointer-events-auto']
                    .filter(Boolean)
                    .join(' ')}
                >
                  <div className={classes.questionTitleGroup}>
                    <span className={classes.questionNumber}>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className={classes.questionText}>{getRenderable(item.title)}</h3>
                  </div>
                  <span className={classes.questionSymbol} aria-hidden="true">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
                {isOpen && (
                  <div className={classes.answerPanel}>
                    <p className={classes.answerText}>{getRenderable(item.body)}</p>
                    <div className={classes.referenceRow}>
                      <span className={classes.referenceLabel}>
                        {getRenderable(item.metaLabel)}
                      </span>
                      <span className={classes.referenceValue}>
                        {getRenderable(item.metaValue)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className={classes.noticeCallout}>
          <p className={classes.noticeText}>
            <strong className={classes.noticeStrong}>
              {getRenderable(props.noticeStrongText)}
            </strong>{' '}
            {getRenderable(props.noticeBodyText)}
          </p>
        </div>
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
