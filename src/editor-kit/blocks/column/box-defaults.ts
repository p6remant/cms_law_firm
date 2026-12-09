import type { Slot } from '@puckeditor/core';
import type { ColumnBlockProps, LayoutFieldProps } from '@/features/editor/types';

/**
 * Smallest comfortable cell while editing. A box can grow past this with its
 * content, but it never shrinks below it: the pinned corner controls need room
 * and a tiny cell is hard to click, drag or drop into.
 */
export const EDITOR_CELL_MIN_PX = 80;

/**
 * Space reserved at the top of a cell for its pinned drag handle and menu
 * button, so nested blocks always sit below the controls instead of underneath
 * them.
 */
export const EDITOR_CELL_CONTROLS_STRIP_PX = 28;

/**
 * Insert layout shared by every Box. It mirrors the editor's `DEFAULT_LAYOUT`
 * but is declared here so defaults can be imported without pulling the field
 * configuration (and its React components) into non-React code.
 */
const BASE_BOX_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'center',
};

/** Box layout for an Equal collection: share the row with the siblings. */
export const GROWING_BOX_LAYOUT: LayoutFieldProps = { ...BASE_BOX_LAYOUT, grow: true };

/** Box layout for blocks that should hug their content. */
export const FIT_BOX_LAYOUT: LayoutFieldProps = { ...BASE_BOX_LAYOUT, fitContent: true };

/** Props of a box inserted by a Column collection or a preset. */
export function boxDefaults(layout: LayoutFieldProps = GROWING_BOX_LAYOUT): ColumnBlockProps {
  return {
    items: [],
    gap: 0,
    horizontalAlign: 'stretch',
    verticalAlign: 'start',
    backgroundColor: '',
    borderWidth: 0,
    borderColor: '',
    borderRadius: 0,
    boxShadow: 'none',
    // Clone so inserted boxes never share a layout object with each other.
    layout: { ...layout },
  };
}

type SlotItem = Slot[number];

/**
 * Wraps a child block in a Box cell so presets are composed from the same
 * primitives the palette exposes instead of a separate monolithic block.
 *
 * `overrides` lets a preset pin per-cell alignment (for example a navbar that
 * puts the logo left, the links centre and the call to action right) without
 * repeating `boxDefaults`.
 */
export function boxWith(
  child: SlotItem,
  layout: LayoutFieldProps = FIT_BOX_LAYOUT,
  overrides: Partial<ColumnBlockProps> = {}
): SlotItem {
  return {
    type: 'ColumnBlock',
    props: { ...boxDefaults(layout), ...overrides, items: [child] },
  };
}

/**
 * A freshly dropped Column starts with one Box, so the block is usable straight
 * away and its width distribution has something to act on.
 */
export const COLUMN_BOX_DEFAULT_ITEMS: Slot = [
  { type: 'ColumnBlock', props: boxDefaults(GROWING_BOX_LAYOUT) },
];
