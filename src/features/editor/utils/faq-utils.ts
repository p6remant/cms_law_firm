import type { AccordionItem, LayoutFieldProps } from '@/features/editor/types';

const LEGACY_LIST_TYPE = 'FaqList';
const LEGACY_ITEM_TYPE = 'FaqItem';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Reads the copy out of an inline Text slot (`[{ type: 'Text', props: {
 * content } }]`), which is how the removed FaqItem stored its question/answer.
 */
function readSlotText(slot: unknown): string {
  if (!Array.isArray(slot)) return '';
  for (const node of slot) {
    if (isRecord(node) && node.type === 'Text' && isRecord(node.props)) {
      const content = node.props.content;
      if (typeof content === 'string') return content;
    }
  }
  return '';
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

/** Turns one saved FaqList into the Accordion block replacement. */
function migrateLegacyList(node: UnknownRecord): UnknownRecord {
  const props = isRecord(node.props) ? node.props : {};
  const rows = Array.isArray(props.items) ? props.items : [];
  const items: AccordionItem[] = [];

  for (const row of rows) {
    if (!isRecord(row) || row.type !== LEGACY_ITEM_TYPE || !isRecord(row.props)) continue;
    items.push({
      label: readSlotText(row.props.question),
      description: readSlotText(row.props.answer),
    });
  }

  const accordionProps: UnknownRecord = {
    items,
    allowMultipleOpen: false,
    expandIcon: 'chevron',
    defaultOpenIndex: -1,
    layout: legacyListLayout(props.separated === true),
  };

  // Keep the saved node id so history, selection and anchors stay stable.
  if (typeof props.id === 'string') {
    accordionProps.id = props.id;
  }

  return { type: 'AccordionGroupBlock', props: accordionProps };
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
 * the Accordion block, lifting each row's inline copy into the accordion's
 * `label` / `description` pair. Returns the input untouched when no legacy list
 * exists, so ordinary pages keep their object identity.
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
