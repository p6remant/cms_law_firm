import type { CSSProperties } from 'react';
import type { DividerStyle } from '@/features/editor/types';

export const DIVIDER_STYLES: readonly DividerStyle[] = ['solid', 'dashed', 'dotted', 'double'];

export const DIVIDER_STYLE_OPTIONS: { label: string; value: DividerStyle }[] = [
  { label: 'Solid', value: 'solid' },
  { label: 'Dashed', value: 'dashed' },
  { label: 'Dotted', value: 'dotted' },
  { label: 'Double', value: 'double' },
];

export const MIN_DIVIDER_THICKNESS_PX = 1;
export const MAX_DIVIDER_THICKNESS_PX = 8;

export function normalizeDividerStyle(value: unknown): DividerStyle {
  return DIVIDER_STYLES.includes(value as DividerStyle) ? (value as DividerStyle) : 'solid';
}

export function clampDividerThickness(value: unknown): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return MIN_DIVIDER_THICKNESS_PX;
  return Math.min(
    MAX_DIVIDER_THICKNESS_PX,
    Math.max(MIN_DIVIDER_THICKNESS_PX, Math.round(numeric))
  );
}

export type ResolveDividerStyleParams = {
  style?: unknown;
  thicknessPx?: unknown;
  color?: string;
};

/**
 * Builds the divider rule style. An empty colour resolves to `currentColor` so
 * the line inherits the surrounding text colour instead of disappearing on dark
 * sections. Longhands are used so the browser's default `hr` border cannot leak
 * through.
 */
export function resolveDividerStyle({
  style,
  thicknessPx,
  color,
}: ResolveDividerStyleParams): CSSProperties {
  const thickness = clampDividerThickness(thicknessPx);
  const trimmedColor = typeof color === 'string' ? color.trim() : '';

  return {
    margin: 0,
    borderWidth: 0,
    borderTopWidth: `${String(thickness)}px`,
    borderTopStyle: normalizeDividerStyle(style),
    borderTopColor: trimmedColor || 'currentColor',
  };
}
