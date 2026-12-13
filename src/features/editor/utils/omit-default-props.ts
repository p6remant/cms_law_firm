import type { PuckPageData } from '@/features/editor/types';

type PuckNode = {
  type: string;
  props: Record<string, unknown>;
};

/**
 * Render-time defaults that match missing-prop behaviour in section/column
 * resolvers and BackgroundLayers. Only these keys may be omitted from saved
 * JSON; authored non-defaults (e.g. Section `borderWidth: 1`) are kept.
 */
const SHARED_BACKGROUND_LAYER_DEFAULTS = {
  backgroundImage: '',
  backgroundImageOpacity: 100,
  backgroundPosition: 'center',
  overlayColor: '',
  overlayOpacity: 50,
} as const;

const SECTION_LIKE_OMITTABLE_DEFAULTS = {
  anchorId: '',
  background: 'none',
  backgroundColor: '',
  ...SHARED_BACKGROUND_LAYER_DEFAULTS,
  heightMode: 'auto',
  borderWidth: 0,
  borderStyle: 'solid',
  borderSides: 'all',
  borderColor: '',
  borderRadius: 0,
  borderRadiusFull: false,
  boxShadow: 'none',
  contentWidth: 'full',
  widthMode: 'fill',
  position: 'static',
  overflow: 'visible',
} as const;

const COLUMN_BLOCK_OMITTABLE_DEFAULTS = {
  gap: 0,
  horizontalAlign: 'stretch',
  verticalAlign: 'start',
  backgroundColor: '',
  borderWidth: 0,
  borderColor: '',
  borderRadius: 0,
  boxShadow: 'none',
  ...SHARED_BACKGROUND_LAYER_DEFAULTS,
} as const;

const TYPE_OMITTABLE_DEFAULTS: Record<string, Record<string, unknown>> = {
  SectionBlock: SECTION_LIKE_OMITTABLE_DEFAULTS,
  Navbar: SECTION_LIKE_OMITTABLE_DEFAULTS,
  Hero: SECTION_LIKE_OMITTABLE_DEFAULTS,
  Logos: SECTION_LIKE_OMITTABLE_DEFAULTS,
  FormBlock: {
    backgroundColor: '',
    ...SHARED_BACKGROUND_LAYER_DEFAULTS,
    heightMode: 'auto',
    borderStyle: 'solid',
    borderRadiusFull: false,
    widthMode: 'fill',
    position: 'static',
    overflow: 'visible',
  },
  ColumnBlock: COLUMN_BLOCK_OMITTABLE_DEFAULTS,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPuckNode(value: unknown): value is PuckNode {
  return isRecord(value) && typeof value.type === 'string' && isRecord(value.props);
}

function isSlotLike(value: unknown): value is PuckNode[] {
  return Array.isArray(value) && value.length > 0 && value.every(isPuckNode);
}

/** Drops props that equal the component's documented render-time defaults. */
export function omitDefaultPropsFromNode(node: PuckNode): PuckNode {
  const defaults = TYPE_OMITTABLE_DEFAULTS[node.type];
  const nextProps: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(node.props)) {
    if (
      defaults &&
      Object.prototype.hasOwnProperty.call(defaults, key) &&
      Object.is(value, defaults[key])
    ) {
      continue;
    }
    if (isSlotLike(value)) {
      nextProps[key] = value.map((child) => omitDefaultPropsFromNode(child));
      continue;
    }
    nextProps[key] = value;
  }

  return {
    ...node,
    props: nextProps,
  };
}

/**
 * Returns a copy of page data with redundant default props removed from every
 * component node. Missing props remain backward-compatible via render resolvers.
 */
export function omitDefaultPropsFromPageData(data: PuckPageData): PuckPageData {
  const nextContent = Array.isArray(data.content)
    ? data.content.map((node) =>
        isPuckNode(node) ? (omitDefaultPropsFromNode(node) as (typeof data.content)[number]) : node
      )
    : data.content;

  return {
    ...data,
    content: nextContent,
  };
}
