import { createElement, useState, type CSSProperties } from 'react';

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

function getString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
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
  const style = Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string | number] =>
        typeof entry[1] === 'string' || typeof entry[1] === 'number'
    )
  );
  return style;
}

function getNodeStyle(props: JsonRecord): CSSProperties {
  const styles = isRecord(props.styles) ? props.styles : {};
  return { ...toStyle(styles.vars), ...toStyle(props.style) };
}

function getSafeTag(value: unknown, fallback: SafeTag): SafeTag {
  const tag = getString(value, fallback);
  return safeTags[tag] ?? fallback;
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

function TemplateContainer({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const tag = getSafeTag(props.as, 'div');
  const className = getString(props.className);
  const id = getString(props.anchorId);
  const ariaLabel = getString(props.ariaLabel);
  const ariaLabelledBy = getString(props.ariaLabelledBy);
  const ariaHidden = typeof props.ariaHidden === 'boolean' ? props.ariaHidden : undefined;

  return createElement(
    tag,
    {
      id: id || undefined,
      className,
      style: getNodeStyle(props),
      'aria-label': ariaLabel || undefined,
      'aria-labelledby': ariaLabelledBy || undefined,
      'aria-hidden': ariaHidden,
    },
    getNodeContent(props.content, preview)
  );
}

function TemplateText({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const tag = getSafeTag(props.tag, 'p');
  const content = Array.isArray(props.content)
    ? getNodeContent(props.content, preview)
    : getString(props.text);
  return createElement(
    tag,
    {
      id: getString(props.anchorId) || undefined,
      className: getString(props.className),
      style: getNodeStyle(props),
      'aria-hidden': typeof props.ariaHidden === 'boolean' ? props.ariaHidden : undefined,
    },
    content
  );
}

function TemplateLink({ props }: { props: JsonRecord }) {
  const href = getString(props.href, '#');
  const text = getString(props.text);
  const arrow = getString(props.arrow);
  return (
    <a
      href={href}
      target={getString(props.target) || undefined}
      rel={props.target === '_blank' ? 'noreferrer' : undefined}
      className={getString(props.className)}
      style={getNodeStyle(props)}
      aria-label={getString(props.ariaLabel) || undefined}
    >
      {text}
      {arrow && (
        <span className={getString(props.arrowClassName)} aria-hidden="true">
          {arrow === 'right' ? '→' : arrow}
        </span>
      )}
    </a>
  );
}

function TemplateImage({ props }: { props: JsonRecord }) {
  const fill = props.fill === true;
  const image = (
    <img
      src={getString(props.src)}
      alt={getString(props.alt)}
      sizes={getString(props.sizes) || undefined}
      className={`${getString(props.imageClassName)}${fill ? ' absolute inset-0 h-full w-full' : ''}`}
      loading={props.priority === true ? 'eager' : 'lazy'}
    />
  );

  return (
    <span className={getString(props.wrapperClassName)} style={getNodeStyle(props)}>
      {image}
      {getString(props.overlayClassName) && (
        <span
          aria-hidden="true"
          className={getString(props.overlayClassName)}
          style={toStyle(props.overlayStyle)}
        />
      )}
    </span>
  );
}

function TemplateHeader({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const classes = getClasses(props);
  const links = getRecords(props.links);
  const brandTitle = getString(props.brandTitle);
  const brandHref = getString(props.brandHref, '#');
  return (
    <header className={classes.header} style={getNodeStyle(props)}>
      <div className={classes.container}>
        <div className={classes.bar}>
          <a
            href={brandHref}
            className={classes.brandLink}
            aria-label={getString(props.brandAriaLabel) || undefined}
          >
            <span className={classes.emblem} aria-hidden="true">
              LC
            </span>
            <span className={classes.brandTextCol}>
              <span className={classes.brandTitle}>{brandTitle}</span>
              <span className={classes.brandSubtitle}>{getString(props.brandSubtitle)}</span>
              {getString(props.brandSecondarySubtitle) && (
                <span className={classes.brandSecondarySubtitle}>
                  {getString(props.brandSecondarySubtitle)}
                </span>
              )}
            </span>
          </a>
          <nav
            className={
              preview ? 'flex items-center gap-3 text-[9px] text-slate-600' : classes.desktopNav
            }
          >
            {links.map((link, index) => (
              <a
                key={getString(link.id, `link-${String(index)}`)}
                href={getString(link.href, '#')}
                className={classes.navLinkBase}
              >
                {getString(link.label)}
              </a>
            ))}
          </nav>
          {!preview && (
            <a href={getString(props.ctaHref, '#')} className={classes.desktopCtaButton}>
              {getString(props.ctaLabel)}
            </a>
          )}
        </div>
      </div>
    </header>
  );
}

function TemplateOrbital({ props, preview }: { props: JsonRecord; preview: boolean }) {
  const classes = getClasses(props);
  const items = getRecords(props.items);
  const slots = getRecords(props.slots);

  if (preview) {
    return (
      <div className="relative mx-auto aspect-square w-full max-w-[490px]">
        <div className="absolute left-1/2 top-1/2 h-[78%] w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/20" />
        <div className="absolute left-1/2 top-1/2 h-[64%] w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-accent/30" />
        <div className="absolute left-1/2 top-1/2 h-[39%] w-[39%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10" />
        <span className="absolute left-[18%] top-[24%] h-3 w-3 rounded-full border-2 border-white bg-accent shadow-sm" />
        <span className="absolute bottom-[18%] right-[22%] h-3 w-3 rounded-full border-2 border-white bg-accent shadow-sm" />
        <span className="absolute right-[20%] top-[19%] h-3 w-3 rounded-full border-2 border-white bg-accent shadow-sm" />
        <span className="absolute left-1/2 top-1/2 flex h-[36%] w-[36%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-accent text-center text-white shadow-md">
          <span className="text-[9px] font-medium uppercase tracking-[0.2em]">
            {getString(props.centerTopLabel)}
          </span>
          <span className="mt-1 font-serif text-2xl italic leading-tight">
            {getString(props.centerMainLabel)}
          </span>
        </span>
      </div>
    );
  }

  return (
    <>
      <div className={classes.orbitalContainer}>
        <div className={classes.outerRing} />
        <div className={classes.innerRing} />
        <div className={classes.haloRing} />
        <a href={getString(props.centerHref, '#')} className={classes.centerHub}>
          <span className={classes.centerHubTopLabel}>{getString(props.centerTopLabel)}</span>
          <span className={classes.centerHubMainLabel}>{getString(props.centerMainLabel)}</span>
        </a>
        {slots.slice(0, 5).map((slot, index) => {
          const item = items[index];
          if (!item) {
            return null;
          }
          return (
            <div
              key={getString(item.id, `slot-${String(index)}`)}
              className={[classes.orbitalSlotBase, getString(slot.positionClass)]
                .filter(Boolean)
                .join(' ')}
            >
              <div
                className={classes.orbitalFloatWrapper}
                style={{ animationDelay: getString(slot.floatDelay) }}
              >
                <a href={getString(item.href, '#')} className={classes.orbitalCard}>
                  <span className={classes.orbitalCardNumber}>{getString(item.number)}</span>
                  <span className={classes.orbitalCardTitle}>{getString(item.label)}</span>
                </a>
              </div>
            </div>
          );
        })}
      </div>
      <div className={classes.mobileContainer}>
        <div className={classes.mobileHeaderBar}>
          <span>
            <span className={classes.mobileHeaderTopLabel}>{getString(props.centerTopLabel)}</span>
            <span className={classes.mobileHeaderTitle}>{getString(props.centerMainLabel)}</span>
          </span>
          <a href={getString(props.centerHref, '#')} className={classes.mobileHeaderLink}>
            {getString(props.mobileViewAllLabel)}
          </a>
        </div>
        <div className={classes.mobileCardsGrid}>
          {items.map((item, index) => (
            <a
              key={getString(item.id, `practice-${String(index)}`)}
              href={getString(item.href, '#')}
              className={classes.mobileCard}
            >
              <span className={classes.mobileCardNumber}>{getString(item.number)}</span>
              <span className={classes.mobileCardTitle}>{getString(item.label)}</span>
            </a>
          ))}
        </div>
      </div>
    </>
  );
}

function TemplateAccordionList({ props }: { props: JsonRecord }) {
  const classes = getClasses(props);
  const items = getRecords(props.items);
  return (
    <div className={classes.listWrapper}>
      {items.map((item, index) => (
        <details
          key={getString(item.id, `item-${String(index)}`)}
          id={getString(item.anchorId) || undefined}
          className={classes.article}
          open={item.id === props.defaultExpandedId}
        >
          <summary className={classes.toggleButton}>
            <span className={classes.itemNumber}>{getString(item.number)}</span>
            <span className={classes.itemTitle}>{getString(item.title)}</span>
            <span className={classes.toggleSymbol} aria-hidden="true">
              +
            </span>
          </summary>
          <div className={classes.articleGrid}>
            <div className={classes.articleLeftCol}>
              <p className={classes.itemSubtitle}>{getString(item.subtitle)}</p>
              <div className={classes.metaBox}>
                <p className={classes.metaLabel}>{getString(item.metaLabel)}</p>
                <p className={classes.metaText}>{getString(item.metaText)}</p>
              </div>
            </div>
            <div className={classes.articleRightCol}>
              <p className={classes.itemDescription}>{getString(item.description)}</p>
              <p className={classes.itemSecondaryDescription}>
                {getString(item.secondaryDescription)}
              </p>
              <div className={classes.expandedPanel}>
                <h4 className={classes.detailHeading}>{getString(item.detailHeading)}</h4>
                <ul className={classes.bulletsList}>
                  {(Array.isArray(item.bullets) ? item.bullets : []).map((bullet, bulletIndex) => {
                    const bulletRecord = isRecord(bullet) ? bullet : null;
                    const bulletText = bulletRecord
                      ? getString(bulletRecord.text, getString(bulletRecord.label))
                      : getString(bullet);
                    return (
                      <li
                        key={getString(bulletRecord?.id, `bullet-${String(bulletIndex)}`)}
                        className={classes.bulletItem}
                      >
                        <span className={classes.bulletMarker} aria-hidden="true">
                          •
                        </span>
                        {bulletText}
                      </li>
                    );
                  })}
                </ul>
                <p className={classes.sideMetaLabel}>{getString(item.sideMetaLabel)}</p>
                <p className={classes.sideMetaValue}>{getString(item.sideMetaValue)}</p>
                {getString(item.actionLabel) && (
                  <a href={getString(item.actionHref, '#')} className={classes.actionLink}>
                    {getString(item.actionLabel)}
                  </a>
                )}
              </div>
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}

function TemplateTabbedAccordion({ props }: { props: JsonRecord }) {
  const classes = getClasses(props);
  const categories = getRecords(props.categories);
  const items = getRecords(props.items);
  const [activeCategoryId, setActiveCategoryId] = useState(() => getString(categories[0]?.id));
  const activeCategory = categories.find((category) => category.id === activeCategoryId);
  const visibleItems = items.filter((item) => item.categoryId === activeCategoryId);

  return (
    <div className={classes.mainGrid}>
      <aside className={classes.leftCol}>
        <h3 className={classes.filterHeading}>{getString(props.filterHeading)}</h3>
        <div className={classes.tablist}>
          {categories.map((category, index) => {
            const active = category.id === activeCategoryId;
            return (
              <button
                key={getString(category.id, `category-${String(index)}`)}
                type="button"
                onClick={() => {
                  setActiveCategoryId(getString(category.id));
                }}
                className={[
                  classes.tabButtonBase,
                  active ? classes.tabButtonActive : classes.tabButtonInactive,
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-pressed={active}
              >
                <span className={classes.tabLabel}>{getString(category.label)}</span>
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
        <div className={classes.scopeBox}>
          <h4 className={classes.scopeHeading}>{getString(props.scopeHeading)}</h4>
          <p className={classes.scopeDescription}>{getString(activeCategory?.description)}</p>
        </div>
      </aside>
      <div className={classes.rightCol}>
        <div className={classes.accordionList}>
          {visibleItems.map((item, index) => (
            <details
              key={getString(item.id, `question-${String(index)}`)}
              className={classes.questionItem}
            >
              <summary className={classes.questionTrigger}>
                <span className={classes.questionTitleGroup}>
                  <span className={classes.questionNumber}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className={classes.questionText}>{getString(item.title)}</span>
                </span>
                <span className={classes.questionSymbol} aria-hidden="true">
                  +
                </span>
              </summary>
              <div className={classes.answerPanel}>
                <p className={classes.answerText}>{getString(item.body)}</p>
                <div className={classes.referenceRow}>
                  <span className={classes.referenceLabel}>{getString(item.metaLabel)}</span>
                  <span className={classes.referenceValue}>{getString(item.metaValue)}</span>
                </div>
              </div>
            </details>
          ))}
        </div>
        <p className={classes.noticeCallout}>
          <strong className={classes.noticeStrong}>{getString(props.noticeStrongText)}</strong>{' '}
          <span className={classes.noticeText}>{getString(props.noticeBodyText)}</span>
        </p>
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
      return <TemplateLink props={props} />;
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
