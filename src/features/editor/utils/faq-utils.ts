import type { AccordionItem, LayoutFieldProps } from '@/features/editor/types';

const LEGACY_LIST_TYPE = 'FaqList';
const LEGACY_ITEM_TYPE = 'FaqItem';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Turns inline HTML / entities from the old FAQ Text slots into plain copy. */
export function stripInlineMarkup(value: string): string {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function collectTextNodes(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const entry of value) collectTextNodes(entry, out);
  } else if (isRecord(value)) {
    if (
      (value.type === 'Text' || value.type === 'LinkBlock') &&
      isRecord(value.props) &&
      typeof value.props.content === 'string'
    ) {
      const cleaned = stripInlineMarkup(value.props.content);
      if (cleaned) out.push(cleaned);
    } else {
      for (const child of Object.values(value)) collectTextNodes(child, out);
    }
  }
  return out;
}

/**
 * True when a slot holds more than plain Text/Link copy (columns, buttons,
 * nested sections). Those rows keep their blocks instead of becoming accordion
 * strings.
 */
function slotHasRichBlocks(slot: unknown): boolean {
  if (!Array.isArray(slot)) return false;
  for (const node of slot) {
    if (!isRecord(node) || typeof node.type !== 'string') continue;
    if (node.type === 'Text' || node.type === 'LinkBlock') continue;
    return true;
  }
  return false;
}

/** Pulls `01` out of labels like `01 Business & Corporate` when present. */
function splitNumberedLabel(label: string): { number?: string; label: string } {
  const match = /^(\d{1,3})\s+(.*)$/.exec(label);
  if (!match?.[1] || !match[2]) return { label };
  return { number: match[1], label: match[2] };
}

/** Keeps the centered preset's 40px gap above the list, now as block padding. */
function legacyListLayout(separated: boolean): LayoutFieldProps {
  return {
    padding: '0px',
    paddingBox: { mode: 'all', top: separated ? 40 : 0, right: 0, bottom: 0, left: 0 },
    widthPercent: 100,
    align: 'left',
  };
}

function migrateSimpleRow(rowProps: UnknownRecord): AccordionItem | null {
  const questionTexts = collectTextNodes(rowProps.question);
  const answerTexts = collectTextNodes(rowProps.answer);
  if (questionTexts.length === 0 && answerTexts.length === 0) return null;

  const heading = questionTexts[0] ?? '';
  const { number, label } = splitNumberedLabel(heading);
  const description = answerTexts.join('\n\n');
  return {
    ...(number ? { number } : {}),
    label: label || heading || 'Question',
    description,
  };
}

/** Accordion replacement when every row is plain Text / Link copy. */
function migrateToAccordion(node: UnknownRecord): UnknownRecord {
  const props = isRecord(node.props) ? node.props : {};
  const rows = Array.isArray(props.items) ? props.items : [];
  const items: AccordionItem[] = [];

  for (const row of rows) {
    if (!isRecord(row) || row.type !== LEGACY_ITEM_TYPE || !isRecord(row.props)) continue;
    const item = migrateSimpleRow(row.props);
    if (item) items.push(item);
  }

  const accordionProps: UnknownRecord = {
    items,
    allowMultipleOpen: false,
    expandIcon: 'chevron',
    defaultOpenIndex: -1,
    dividerColor: typeof props.dividerColor === 'string' ? props.dividerColor : '',
    iconColor: typeof props.iconColor === 'string' ? props.iconColor : '',
    numberColor: typeof props.iconColor === 'string' ? props.iconColor : '',
    titleColor: '',
    bodyColor: '',
    layout: legacyListLayout(props.separated === true),
  };

  if (typeof props.id === 'string') {
    accordionProps.id = props.id;
  }

  return { type: 'AccordionGroupBlock', props: accordionProps };
}

/**
 * Rich FAQ rows (practice hub) keep their nested blocks inside bordered
 * sections so no copy or CTAs are dropped. Expand/collapse is not preserved
 * for those rows; simple FAQ lists still become Accordion.
 */
function migrateToStackedSections(node: UnknownRecord): UnknownRecord {
  const props = isRecord(node.props) ? node.props : {};
  const rows = Array.isArray(props.items) ? props.items : [];
  const divider =
    typeof props.dividerColor === 'string' && props.dividerColor ? props.dividerColor : '#e5e5e5';

  const items = rows.flatMap((row, index) => {
    if (!isRecord(row) || row.type !== LEGACY_ITEM_TYPE || !isRecord(row.props)) return [];
    const question: unknown[] = Array.isArray(row.props.question)
      ? (row.props.question as unknown[])
      : [];
    const answer: unknown[] = Array.isArray(row.props.answer)
      ? (row.props.answer as unknown[])
      : [];
    const rowId = typeof row.props.id === 'string' ? row.props.id : `faq-row-${String(index)}`;
    return [
      {
        type: 'SectionBlock',
        props: {
          id: rowId,
          anchorId: '',
          background: 'none',
          backgroundColor: '',
          heightMode: 'auto',
          contentWidth: 'full',
          borderWidth: 1,
          borderStyle: 'solid',
          borderSides: 'bottom',
          borderColor: divider,
          borderRadius: 0,
          borderRadiusFull: false,
          boxShadow: 'none',
          widthMode: 'fill',
          position: 'static',
          overflow: 'visible',
          layout: {
            padding: '0px',
            paddingBox: { mode: 'all', top: 20, right: 0, bottom: 20, left: 0 },
            widthPercent: 100,
            align: 'left',
          },
          items: [...question, ...answer],
        },
      },
    ];
  });

  const sectionProps: UnknownRecord = {
    anchorId: '',
    background: 'none',
    backgroundColor: '',
    heightMode: 'auto',
    contentWidth: 'full',
    borderWidth: 0,
    borderStyle: 'solid',
    borderSides: 'all',
    borderColor: '',
    borderRadius: 0,
    borderRadiusFull: false,
    boxShadow: 'none',
    widthMode: 'fill',
    position: 'static',
    overflow: 'visible',
    layout: legacyListLayout(props.separated === true),
    items,
  };

  if (typeof props.id === 'string') {
    sectionProps.id = props.id;
  }

  return { type: 'SectionBlock', props: sectionProps };
}

function isRichFaqList(node: UnknownRecord): boolean {
  const props = isRecord(node.props) ? node.props : {};
  const rows = Array.isArray(props.items) ? props.items : [];
  // Only the question layout decides: practice-hub rows nest columns in the
  // question. Tab FAQs keep a plain Text question (even when the answer wraps
  // a CTA section) and become Accordion copy.
  return rows.some((row) => {
    if (!isRecord(row) || !isRecord(row.props)) return false;
    return slotHasRichBlocks(row.props.question);
  });
}

/** Turns one saved FaqList into Accordion, or stacked sections when rows are rich. */
function migrateLegacyList(node: UnknownRecord): UnknownRecord {
  return isRichFaqList(node) ? migrateToStackedSections(node) : migrateToAccordion(node);
}

function containsLegacyList(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.some(containsLegacyList);
  }
  if (!isRecord(value)) {
    return false;
  }
  if (value.type === LEGACY_LIST_TYPE) {
    return true;
  }
  return Object.values(value).some(containsLegacyList);
}

/**
 * Converts saved FAQ presets from the removed `FaqList` / `FaqItem` blocks to
 * Accordion (plain copy) or stacked Section rows (rich nested blocks). Returns
 * the input untouched when no legacy list exists.
 */
export function migrateLegacyFaqData<T>(data: T): T {
  if (!containsLegacyList(data)) {
    return data;
  }

  const visit = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map(visit);
    }
    if (!isRecord(value)) {
      return value;
    }
    if (value.type === LEGACY_LIST_TYPE) {
      return migrateLegacyList(value);
    }
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, visit(entry)]));
  };

  return visit(data) as T;
}
