import type { CSSProperties } from 'react';
import type { PaddingBoxValue, ResponsiveBreakpointOverride, ResponsiveProps } from '../types.ts';

type CSSVarMap = Record<`--${string}`, string>;

export type ResponsiveStyleResult = {
  className: string;
  style: CSSProperties;
};

const JUSTIFY_CSS_MAP: Record<'start' | 'center' | 'end' | 'between', string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
};

const TABLET_GRID_STEP_DOWN: Record<1 | 2 | 3 | 4 | 5, 1 | 2 | 3 | 4 | 5> = {
  1: 1,
  2: 2,
  3: 2,
  4: 2,
  5: 3,
};

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.length === 0) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function clampGridColumns(value: unknown, fallback: 1 | 2 | 3 | 4 | 5 = 1): 1 | 2 | 3 | 4 | 5 {
  const num = toFiniteNumber(value);
  if (num === null) return fallback;
  const clamped = Math.min(5, Math.max(1, Math.round(num)));
  return clamped as 1 | 2 | 3 | 4 | 5;
}

function clampGapPx(value: unknown, fallback = 0): number {
  const num = toFiniteNumber(value);
  if (num === null) return fallback;
  return Math.min(64, Math.max(0, Math.round(num)));
}

function clampWidthPercent(value: unknown): number | null {
  const num = toFiniteNumber(value);
  if (num === null) return null;
  return Math.min(100, Math.max(10, Math.round(num)));
}

function clampPaddingSidePx(value: unknown): number {
  const num = toFiniteNumber(value);
  if (num === null) return 0;
  return Math.max(0, Math.round(num));
}

function normalizeDirection(value: unknown): 'row' | 'column' | undefined {
  return value === 'row' || value === 'column' ? value : undefined;
}

function normalizeJustify(value: unknown): 'start' | 'center' | 'end' | 'between' | undefined {
  return value === 'start' || value === 'center' || value === 'end' || value === 'between'
    ? value
    : undefined;
}

function normalizeFlexAlignToJustify(value: unknown): 'start' | 'center' | 'end' | undefined {
  if (value === 'left' || value === 'start') return 'start';
  if (value === 'center') return 'center';
  if (value === 'right' || value === 'end') return 'end';
  return undefined;
}

function isPaddingBox(value: unknown): value is PaddingBoxValue {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasBreakpointOverride(override?: ResponsiveBreakpointOverride): boolean {
  if (!override || typeof override !== 'object') return false;
  return (
    override.hidden === true ||
    normalizeDirection(override.direction) !== undefined ||
    override.columns !== undefined ||
    toFiniteNumber(override.gap) !== null ||
    override.align !== undefined ||
    normalizeJustify(override.justify) !== undefined ||
    isPaddingBox(override.paddingBox) ||
    toFiniteNumber(override.widthPercent) !== null
  );
}

/**
 * Returns true when any tablet or mobile override is defined.
 */
export function hasResponsiveOverrides(responsive?: ResponsiveProps): boolean {
  if (!responsive || typeof responsive !== 'object') return false;
  return hasBreakpointOverride(responsive.tablet) || hasBreakpointOverride(responsive.mobile);
}

/**
 * Returns space-separated visibility classes (`cms-hide-tablet`, `cms-hide-mobile`)
 * in public/preview mode. Always returns `''` in editor mode so blocks remain selectable.
 */
export function resolveResponsiveVisibilityClass(
  responsive?: ResponsiveProps,
  isEditing = false
): string {
  if (isEditing || !responsive) return '';
  const classes: string[] = [];
  if (responsive.tablet?.hidden === true) classes.push('cms-hide-tablet');
  if (responsive.mobile?.hidden === true) classes.push('cms-hide-mobile');
  return classes.join(' ');
}

/**
 * Resolves desktop grid styles and tablet/mobile CSS custom properties.
 * Automatically steps down multi-column grids on tablet/mobile unless explicitly overridden.
 */
export function resolveGridResponsiveProps(
  columns: number,
  gap: number,
  responsive?: ResponsiveProps
): ResponsiveStyleResult {
  const desktopCols = clampGridColumns(columns, 1);
  const desktopGap = clampGapPx(gap, 0);

  const tabletCols =
    responsive?.tablet?.columns !== undefined
      ? clampGridColumns(responsive.tablet.columns, TABLET_GRID_STEP_DOWN[desktopCols])
      : TABLET_GRID_STEP_DOWN[desktopCols];

  const mobileCols =
    responsive?.mobile?.columns !== undefined ? clampGridColumns(responsive.mobile.columns, 1) : 1;

  const vars: CSSVarMap = {
    '--cms-gap-base': `${String(desktopGap)}px`,
    '--cms-grid-cols-tablet': `repeat(${String(tabletCols)}, minmax(0, 1fr))`,
    '--cms-grid-cols-mobile': `repeat(${String(mobileCols)}, minmax(0, 1fr))`,
  };

  if (responsive?.tablet?.gap !== undefined && toFiniteNumber(responsive.tablet.gap) !== null) {
    vars['--cms-gap-tablet'] = `${String(clampGapPx(responsive.tablet.gap, desktopGap))}px`;
  }

  if (responsive?.mobile?.gap !== undefined && toFiniteNumber(responsive.mobile.gap) !== null) {
    vars['--cms-gap-mobile'] = `${String(clampGapPx(responsive.mobile.gap, desktopGap))}px`;
  }

  const style: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: `repeat(${String(desktopCols)}, minmax(0, 1fr))`,
    gap: `${String(desktopGap)}px`,
    ...(vars as CSSProperties),
  };

  return {
    className: 'cms-grid-responsive',
    style,
  };
}

/**
 * Resolves flex container CSS custom properties for tablet and mobile overrides.
 */
export function resolveFlexResponsiveProps(
  direction: 'row' | 'column',
  gap: number,
  justify: 'start' | 'center' | 'end' | 'between',
  responsive?: ResponsiveProps
): ResponsiveStyleResult {
  const baseDir = normalizeDirection(direction) ?? 'row';
  const baseGap = clampGapPx(gap, 0);
  const baseJustify = normalizeJustify(justify) ?? 'start';

  const vars: CSSVarMap = {};
  let hasOverrides = false;

  const tablet = responsive?.tablet;
  if (tablet) {
    const dir = normalizeDirection(tablet.direction);
    if (dir) {
      vars['--cms-flex-dir-tablet'] = dir;
      hasOverrides = true;
    }
    if (tablet.gap !== undefined && toFiniteNumber(tablet.gap) !== null) {
      vars['--cms-gap-tablet'] = `${String(clampGapPx(tablet.gap, baseGap))}px`;
      hasOverrides = true;
    }
    const j = normalizeJustify(tablet.justify) ?? normalizeFlexAlignToJustify(tablet.align);
    if (j) {
      vars['--cms-justify-tablet'] = JUSTIFY_CSS_MAP[j];
      hasOverrides = true;
    }
  }

  const mobile = responsive?.mobile;
  if (mobile) {
    const dir = normalizeDirection(mobile.direction);
    if (dir) {
      vars['--cms-flex-dir-mobile'] = dir;
      hasOverrides = true;
    }
    if (mobile.gap !== undefined && toFiniteNumber(mobile.gap) !== null) {
      vars['--cms-gap-mobile'] = `${String(clampGapPx(mobile.gap, baseGap))}px`;
      hasOverrides = true;
    }
    const j = normalizeJustify(mobile.justify) ?? normalizeFlexAlignToJustify(mobile.align);
    if (j) {
      vars['--cms-justify-mobile'] = JUSTIFY_CSS_MAP[j];
      hasOverrides = true;
    }
  }

  if (!hasOverrides) {
    return { className: '', style: {} };
  }

  vars['--cms-flex-dir-base'] = baseDir;
  vars['--cms-gap-base'] = `${String(baseGap)}px`;
  vars['--cms-justify-base'] = JUSTIFY_CSS_MAP[baseJustify];

  return {
    className: 'cms-flex-responsive',
    style: vars,
  };
}

/**
 * Resolves box/column width and gap CSS custom properties for tablet and mobile.
 */
export function resolveBoxResponsiveProps(responsive?: ResponsiveProps): ResponsiveStyleResult {
  const vars: CSSVarMap = {};
  const classes: string[] = [];

  const tabletWidth = clampWidthPercent(responsive?.tablet?.widthPercent);
  if (tabletWidth !== null) {
    vars['--cms-width-tablet'] = `${String(tabletWidth)}%`;
    classes.push('cms-box-width-tablet');
  }

  const mobileWidth = clampWidthPercent(responsive?.mobile?.widthPercent);
  if (mobileWidth !== null) {
    vars['--cms-width-mobile'] = `${String(mobileWidth)}%`;
    classes.push('cms-box-width-mobile');
  }

  if (responsive?.tablet?.gap !== undefined && toFiniteNumber(responsive.tablet.gap) !== null) {
    vars['--cms-gap-tablet'] = `${String(clampGapPx(responsive.tablet.gap, 0))}px`;
    classes.push('cms-box-gap-tablet');
  }

  if (responsive?.mobile?.gap !== undefined && toFiniteNumber(responsive.mobile.gap) !== null) {
    vars['--cms-gap-mobile'] = `${String(clampGapPx(responsive.mobile.gap, 0))}px`;
    classes.push('cms-box-gap-mobile');
  }

  return {
    className: classes.length > 0 ? ['cms-box-responsive', ...classes].join(' ') : '',
    style: vars,
  };
}

/**
 * Resolves section paddingBox CSS custom properties for tablet and mobile.
 */
export function resolveSectionResponsiveProps(responsive?: ResponsiveProps): ResponsiveStyleResult {
  const vars: CSSVarMap = {};
  const classes: string[] = [];

  const applyPaddingBox = (bp: 'tablet' | 'mobile', box: PaddingBoxValue) => {
    vars[`--cms-pad-top-${bp}`] = `${String(clampPaddingSidePx(box.top))}px`;
    vars[`--cms-pad-right-${bp}`] = `${String(clampPaddingSidePx(box.right))}px`;
    vars[`--cms-pad-bottom-${bp}`] = `${String(clampPaddingSidePx(box.bottom))}px`;
    vars[`--cms-pad-left-${bp}`] = `${String(clampPaddingSidePx(box.left))}px`;
    classes.push(`cms-section-pad-${bp}`);
  };

  if (isPaddingBox(responsive?.tablet?.paddingBox)) {
    applyPaddingBox('tablet', responsive.tablet.paddingBox);
  }

  if (isPaddingBox(responsive?.mobile?.paddingBox)) {
    applyPaddingBox('mobile', responsive.mobile.paddingBox);
  }

  return {
    className: classes.length > 0 ? ['cms-section-responsive', ...classes].join(' ') : '',
    style: vars,
  };
}
